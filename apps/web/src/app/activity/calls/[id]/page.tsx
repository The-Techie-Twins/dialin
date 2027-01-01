"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  PhoneCall,
  Clock,
  Calendar,
  Wrench,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { Badge } from "../../../../components/ui/badge";
import { Button } from "../../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../components/ui/card";
import { Skeleton } from "../../../../components/ui/skeleton";
import { formatDateTime, formatDuration } from "../../../../lib/utils";
import type { CallAction } from "../../../../db/schema";

interface CallDetailData {
  id: string;
  callerPhone: string;
  durationSeconds: number;
  summary: string;
  transcript: string;
  actionsTaken: CallAction[];
  actionCount: number;
  createdAt: string;
  linkedTasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
  }[];
}

function parseTranscriptTurns(transcript: string): {
  speaker: "Agent" | "Caller" | "System";
  text: string;
}[] {
  return transcript
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.toLowerCase().startsWith("agent:")) {
        return { speaker: "Agent" as const, text: line.slice(6).trim() };
      }
      if (line.toLowerCase().startsWith("caller:")) {
        return { speaker: "Caller" as const, text: line.slice(7).trim() };
      }
      return { speaker: "System" as const, text: line };
    });
}

export default function CallDetailPage() {
  const params = useParams<{ id: string }>();
  const callId = params.id;

  const [call, setCall] = useState<CallDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/calls/${callId}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Call log not found");
        return json.data as CallDetailData;
      })
      .then((data) => {
        if (active) setCall(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load call log"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [callId]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-36 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-lg lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !call) {
    return (
      <div className="space-y-4">
        <Link
          href="/activity"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Activity Log
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error || "Call log not found"}
        </div>
      </div>
    );
  }

  const turns = parseTranscriptTurns(call.transcript);
  const actions = Array.isArray(call.actionsTaken) ? call.actionsTaken : [];

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="outline" size="sm">
          <Link href="/activity">
            <ArrowLeft className="h-4 w-4" />
            Activity Log
          </Link>
        </Button>
      </div>

      {/* Header Metadata & Summary */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50 text-[#2563EB]">
                <PhoneCall className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                  {call.callerPhone}
                </p>
                <p className="text-xs text-muted-foreground">
                  Twilio Conversation Relay Call
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-600 sm:ml-auto">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-4 w-4 text-slate-400" />
                {formatDateTime(call.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-4 w-4 text-slate-400" />
                {formatDuration(call.durationSeconds)}
              </span>
              <Badge variant="info" className="tabular-nums">
                {actions.length} action{actions.length === 1 ? "" : "s"} taken
              </Badge>
            </div>
          </div>

          <div className="mt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Call Summary
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {call.summary}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Transcript + Actions Taken */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Full Transcript */}
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle>Transcript</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 divide-y divide-border p-6">
            {turns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No transcript available.
              </p>
            ) : (
              turns.map((turn, idx) => (
                <div key={idx} className={idx === 0 ? "" : "pt-4"}>
                  <div className="flex items-start gap-3.5">
                    <Badge
                      variant={turn.speaker === "Caller" ? "default" : "secondary"}
                      className="mt-0.5 w-16 shrink-0 justify-center text-xs"
                    >
                      {turn.speaker}
                    </Badge>
                    <p className="text-sm leading-relaxed text-foreground">
                      {turn.text}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Actions Taken */}
        <Card>
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle>Actions Taken ({actions.length})</CardTitle>
          </CardHeader>
          {actions.length === 0 ? (
            <CardContent className="p-6 text-sm text-muted-foreground">
              No tool calls were executed during this call.
            </CardContent>
          ) : (
            <div className="divide-y divide-border">
              {actions.map((action, idx) => (
                <div key={idx} className="space-y-2.5 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="gap-1.5 font-mono text-xs font-semibold"
                    >
                      <Wrench className="h-3.5 w-3.5 text-[#2563EB]" />
                      {action.tool}
                    </Badge>
                    {action.timestamp ? (
                      <span className="text-xs tabular-nums text-slate-400">
                        {formatDateTime(action.timestamp)}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-700">
                    {action.summary}
                  </p>
                  {action.taskId ? (
                    <Link
                      href={`/tasks/${action.taskId}`}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2563EB] hover:underline"
                    >
                      Open linked task
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
