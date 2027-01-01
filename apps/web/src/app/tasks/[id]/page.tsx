"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  PhoneCall,
  Trash2,
  Save,
  AlertCircle,
  Check,
  Globe,
} from "lucide-react";
import {
  StatusBadge,
  PriorityBadge,
  VoiceSourceTag,
  OverdueTag,
  EscalationStatusBadge,
} from "../../../components/badges";
import { Modal } from "../../../components/modal";
import { Button } from "../../../components/ui/button";
import { Card, CardContent } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Textarea } from "../../../components/ui/textarea";
import { Label } from "../../../components/ui/label";
import { Skeleton } from "../../../components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select";
import { formatDateTime, formatDuration } from "../../../lib/utils";
import type {
  EscalationStatus,
  TaskPriority,
  TaskSource,
  TaskStatus,
} from "../../../db/schema";

interface TaskDetailData {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  source: TaskSource;
  callLogId: string | null;
  projectId: string;
  assigneeId: string;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; status: string } | null;
  assignee: {
    id: string;
    name: string;
    role: string;
    email: string;
    slackHandle: string;
  } | null;
  callLog: {
    id: string;
    callerPhone: string;
    durationSeconds: number;
    summary: string;
    createdAt: string;
  } | null;
  escalations: {
    id: string;
    level: number;
    message: string;
    status: EscalationStatus;
    slackResponse: string | null;
    createdAt: string;
    recipient: {
      id: string;
      name: string;
      role: string;
      slackHandle: string;
    } | null;
  }[];
}

interface OptionItem {
  id: string;
  name: string;
  role?: string;
}

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const taskId = params.id;

  const [task, setTask] = useState<TaskDetailData | null>(null);
  const [projects, setProjects] = useState<OptionItem[]>([]);
  const [members, setMembers] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [escalateOpen, setEscalateOpen] = useState(false);
  const [escLevel, setEscLevel] = useState<1 | 2 | 3>(1);
  const [escMessage, setEscMessage] = useState("");
  const [escSubmitting, setEscSubmitting] = useState(false);
  const [escFeedback, setEscFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [taskRes, projRes, teamRes] = await Promise.all([
        fetch(`/api/tasks/${taskId}`),
        fetch("/api/projects"),
        fetch("/api/team"),
      ]);
      const taskJson = await taskRes.json();
      if (!taskRes.ok) {
        throw new Error(taskJson.error || "Task not found");
      }
      const projJson = await projRes.json();
      const teamJson = await teamRes.json();

      const t: TaskDetailData = taskJson.data;
      setTask(t);
      setProjects(projJson.data ?? []);
      setMembers(teamJson.data ?? []);

      setTitle(t.title);
      setDescription(t.description ?? "");
      setStatus(t.status);
      setPriority(t.priority);
      setDueDate(t.dueDate ? t.dueDate.slice(0, 10) : "");
      setProjectId(t.projectId);
      setAssigneeId(t.assigneeId);
      setEscMessage(
        `Follow-up requested on '${t.title}'. Please update task status or share an ETA.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load task");
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          status,
          priority,
          dueDate: dueDate ? new Date(`${dueDate}T17:00:00`).toISOString() : null,
          projectId,
          assigneeId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update task");
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this task permanently?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/tasks");
    }
  }

  async function handleEscalate(e: React.FormEvent) {
    e.preventDefault();
    setEscSubmitting(true);
    setEscFeedback(null);
    try {
      const res = await fetch("/api/escalations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          level: escLevel,
          message: escMessage.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send escalation");
      setEscalateOpen(false);
      await loadData();
    } catch (err) {
      setEscFeedback(
        err instanceof Error ? err.message : "Failed to send Slack alert"
      );
    } finally {
      setEscSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-44" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 w-full rounded-lg lg:col-span-2" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error && !task) {
    return (
      <div className="space-y-4">
        <Link
          href="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tasks
        </Link>
        <Card className="border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          {error}
        </Card>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/tasks">
              <ArrowLeft className="h-4 w-4" />
              Tasks
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {task.source === "VOICE" ? <VoiceSourceTag /> : null}
            {task.isOverdue ? <OverdueTag /> : null}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEscalateOpen(true)}
          >
            <Bell className="h-4 w-4 text-muted-foreground" />
            Escalate on Slack
          </Button>
          <Button type="button" variant="destructive" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Editable Task Form */}
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="task-title">Task Title</Label>
                <Input
                  id="task-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 text-base font-semibold"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-desc">Description</Label>
                <Textarea
                  id="task-desc"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add detailed task context..."
                  className="leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as TaskStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODO">To Do</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="BLOCKED">Blocked</SelectItem>
                      <SelectItem value="DONE">Done</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={priority}
                    onValueChange={(v) => setPriority(v as TaskPriority)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Project</Label>
                    {task.project ? (
                      <Link
                        href={`/projects/${task.project.id}`}
                        className="text-xs font-medium text-[#2563EB] hover:underline"
                      >
                        Open project →
                      </Link>
                    ) : null}
                  </div>
                  <Select value={projectId} onValueChange={setProjectId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Assignee</Label>
                  <Select value={assigneeId} onValueChange={setAssigneeId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name} {m.role ? `(${m.role})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="task-due">Due Date</Label>
                  <Input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-5">
                <span className="text-xs tabular-nums text-muted-foreground">
                  Last updated {formatDateTime(task.updatedAt)}
                </span>
                <div className="flex items-center gap-3">
                  {savedToast ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                      <Check className="h-4 w-4" />
                      Saved
                    </span>
                  ) : null}
                  <Button type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right: Source & Origin Call + Escalation History */}
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Source &amp; Origin
              </h2>
              {task.source === "VOICE" ? (
                <div className="mt-3.5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <VoiceSourceTag />
                    <span className="text-[13px] text-slate-600">
                      Logged via Twilio Voice Hotline
                    </span>
                  </div>
                  {task.callLog ? (
                    <div className="rounded-lg border border-border bg-slate-50/80 p-4 text-[13px]">
                      <div className="flex items-center justify-between font-medium text-foreground">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <PhoneCall className="h-4 w-4 text-[#2563EB]" />
                          {task.callLog.callerPhone}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {formatDuration(task.callLog.durationSeconds)}
                        </span>
                      </div>
                      <p className="mt-2 leading-relaxed text-slate-600">
                        {task.callLog.summary}
                      </p>
                      <Link
                        href={`/activity/calls/${task.callLog.id}`}
                        className="mt-3 inline-block font-medium text-[#2563EB] hover:underline"
                      >
                        Inspect call transcript &amp; actions →
                      </Link>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No linked call log record.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3.5 flex items-center gap-2 text-sm text-slate-600">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  Created via Web Workspace on{" "}
                  <span className="tabular-nums">
                    {formatDateTime(task.createdAt)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Escalation History
                </h2>
                <span className="text-xs font-medium tabular-nums text-muted-foreground">
                  {task.escalations.length} alert
                  {task.escalations.length === 1 ? "" : "s"}
                </span>
              </div>

              {task.escalations.length === 0 ? (
                <p className="mt-3.5 text-sm text-muted-foreground">
                  No Slack alerts have been sent for this task.
                </p>
              ) : (
                <ol className="mt-4 space-y-5 border-l-2 border-slate-200 pl-4">
                  {task.escalations.map((esc) => (
                    <li key={esc.id} className="relative">
                      <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#2563EB]" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-foreground">
                          Level {esc.level} ·{" "}
                          {esc.recipient?.slackHandle ?? "Recipient"}
                        </span>
                        <EscalationStatusBadge status={esc.status} />
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                        {esc.message}
                      </p>
                      <p className="mt-1.5 text-xs tabular-nums text-slate-400">
                        {formatDateTime(esc.createdAt)}
                        {esc.recipient?.name ? ` · ${esc.recipient.name}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Escalate on Slack Modal */}
      <Modal
        open={escalateOpen}
        onClose={() => setEscalateOpen(false)}
        title="Escalate Task on Slack"
        description="Triggers a formatted Slack Block Kit alert with a direct link to this task."
      >
        <form onSubmit={handleEscalate} className="space-y-4">
          {escFeedback ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {escFeedback}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label>Escalation Level</Label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { level: 1, title: "Level 1", sub: "Assignee" },
                  { level: 2, title: "Level 2", sub: "Team Lead" },
                  { level: 3, title: "Level 3", sub: "HR / Exec" },
                ] as const
              ).map((item) => (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => setEscLevel(item.level)}
                  className={`cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors ${
                    escLevel === item.level
                      ? "border-[#2563EB] bg-blue-50/70 text-[#1D4ED8]"
                      : "border-border bg-white text-muted-foreground hover:bg-slate-50"
                  }`}
                >
                  <div className="text-sm font-semibold">{item.title}</div>
                  <div className="text-xs">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="esc-msg">Alert Message</Label>
            <Textarea
              id="esc-msg"
              rows={3}
              required
              value={escMessage}
              onChange={(e) => setEscMessage(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEscalateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={escSubmitting}>
              {escSubmitting ? "Sending..." : `Send Level ${escLevel} Alert`}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
