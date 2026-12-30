"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PhoneCall, Bell, AlertCircle, ChevronRight } from "lucide-react";
import { EscalationStatusBadge } from "../../components/badges";
import { UserAvatar } from "../../components/user-avatar";
import { Badge } from "../../components/ui/badge";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { formatDateTime, formatDuration } from "../../lib/utils";
import type { EscalationStatus } from "../../db/schema";

interface CallLogItem {
  id: string;
  callerPhone: string;
  durationSeconds: number;
  summary: string;
  actionCount: number;
  createdAt: string;
}

interface EscalationItem {
  id: string;
  taskId: string;
  level: number;
  message: string;
  status: EscalationStatus;
  slackResponse: string | null;
  createdAt: string;
  task: { id: string; title: string; status: string } | null;
  recipient: {
    id: string;
    name: string;
    role: string;
    slackHandle: string;
  } | null;
}

const LEVEL_NAMES: Record<number, string> = {
  1: "1: Assignee",
  2: "2: Team Lead",
  3: "3: HR",
};

export default function ActivityLogPage() {
  const router = useRouter();
  const [calls, setCalls] = useState<CallLogItem[]>([]);
  const [alerts, setAlerts] = useState<EscalationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      fetch("/api/calls").then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load call logs");
        return json.data ?? [];
      }),
      fetch("/api/escalations").then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load Slack alerts");
        return json.data ?? [];
      }),
    ])
      .then(([callData, alertData]) => {
        if (!active) return;
        setCalls(callData);
        setAlerts(alertData);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load activity log"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Activity Log
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Audit trail of Twilio voice sessions, executed tool actions, and outbound Slack escalations.
        </p>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      <Tabs defaultValue="calls">
        <TabsList>
          <TabsTrigger value="calls">
            <PhoneCall className="h-4 w-4" />
            Call Logs
            <span className="ml-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-xs tabular-nums text-slate-700">
              {calls.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="slack">
            <Bell className="h-4 w-4" />
            Slack Alerts
            <span className="ml-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-xs tabular-nums text-slate-700">
              {alerts.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calls">
          <Card className="overflow-hidden">
            {loading ? (
              <div className="space-y-3 p-6">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : calls.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-muted-foreground">
                No Twilio calls recorded yet. Calls logged via POST /api/calls will appear here.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Caller Phone</TableHead>
                    <TableHead>Summary</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Actions</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead className="text-right" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calls.map((call) => (
                    <TableRow
                      key={call.id}
                      onClick={() => router.push(`/activity/calls/${call.id}`)}
                      className="cursor-pointer"
                    >
                      <TableCell className="whitespace-nowrap font-mono text-[13px] font-medium tabular-nums text-foreground">
                        {call.callerPhone}
                      </TableCell>
                      <TableCell className="max-w-md text-slate-700">
                        <p className="line-clamp-2 leading-relaxed">
                          {call.summary}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-slate-600">
                        {formatDuration(call.durationSeconds)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="info" className="tabular-nums">
                          {call.actionCount} tool
                          {call.actionCount === 1 ? "" : "s"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-[13px] tabular-nums text-muted-foreground">
                        {formatDateTime(call.createdAt)}
                      </TableCell>
                      <TableCell className="text-right text-slate-400">
                        <ChevronRight className="inline h-4 w-4" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="slack">
          <Card className="overflow-hidden">
            {loading ? (
              <div className="space-y-3 p-6">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : alerts.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-muted-foreground">
                No Slack alerts have been triggered yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Task</TableHead>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell className="max-w-[240px]">
                        {alert.task ? (
                          <Link
                            href={`/tasks/${alert.task.id}`}
                            className="font-medium text-[#2563EB] hover:underline"
                          >
                            {alert.task.title}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">
                            Deleted task
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          {alert.recipient ? (
                            <UserAvatar name={alert.recipient.name} size="xs" />
                          ) : null}
                          <div>
                            <div className="font-medium text-foreground">
                              {alert.recipient?.name ?? "—"}
                            </div>
                            <div className="font-mono text-xs text-muted-foreground">
                              {alert.recipient?.slackHandle ?? ""}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="outline">
                          {LEVEL_NAMES[alert.level] ?? `Level ${alert.level}`}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-md text-slate-700">
                        <p className="line-clamp-2 leading-relaxed">
                          {alert.message}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <EscalationStatusBadge status={alert.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-[13px] tabular-nums text-muted-foreground">
                        {formatDateTime(alert.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
