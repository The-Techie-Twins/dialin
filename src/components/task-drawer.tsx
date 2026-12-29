"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Calendar, FolderKanban, User } from "lucide-react";
import {
  StatusBadge,
  PriorityBadge,
  VoiceSourceTag,
  OverdueTag,
} from "./badges";
import { UserAvatar } from "./user-avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDate } from "@/lib/utils";
import type { TaskPriority, TaskSource, TaskStatus } from "@/db/schema";

export interface TaskListItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | Date | null;
  source: TaskSource;
  callLogId: string | null;
  projectId: string;
  assigneeId: string;
  isOverdue: boolean;
  project: { id: string; name: string } | null;
  assignee: {
    id: string;
    name: string;
    role: string;
    slackHandle: string;
  } | null;
}

interface TaskDrawerProps {
  task: TaskListItem | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function TaskDrawer({ task, onClose, onUpdated }: TaskDrawerProps) {
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setStatus(task.status);
      setPriority(task.priority);
    }
  }, [task]);

  async function handleQuickChange(
    field: "status" | "priority",
    value: string
  ) {
    if (!task) return;
    if (field === "status") setStatus(value as TaskStatus);
    if (field === "priority") setPriority(value as TaskPriority);
    setSaving(true);
    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      onUpdated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={Boolean(task)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="max-w-lg p-0">
        {task ? (
          <>
            <SheetHeader className="px-6 py-4 pr-12">
              <SheetTitle className="sr-only">{task.title}</SheetTitle>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={status} />
                  {task.source === "VOICE" ? <VoiceSourceTag /> : null}
                  {task.isOverdue ? <OverdueTag /> : null}
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/tasks/${task.id}`}>
                    Open full page
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                </Button>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <h2 className="text-lg font-semibold leading-snug text-foreground">
                  {task.title}
                </h2>
                <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {task.description || "No description provided."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-slate-50/70 p-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Status
                  </Label>
                  <Select
                    value={status}
                    disabled={saving}
                    onValueChange={(v) => handleQuickChange("status", v)}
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
                  <Label className="text-xs font-medium text-muted-foreground">
                    Priority
                  </Label>
                  <Select
                    value={priority}
                    disabled={saving}
                    onValueChange={(v) => handleQuickChange("priority", v)}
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
              </div>

              <Separator />

              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <FolderKanban className="h-4 w-4" />
                    Project
                  </span>
                  {task.project ? (
                    <Link
                      href={`/projects/${task.project.id}`}
                      className="font-medium text-[#2563EB] hover:underline"
                    >
                      {task.project.name}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <User className="h-4 w-4" />
                    Assignee
                  </span>
                  <div className="flex items-center gap-2">
                    {task.assignee ? (
                      <UserAvatar name={task.assignee.name} size="xs" />
                    ) : null}
                    <span className="font-medium text-foreground">
                      {task.assignee?.name ?? "Unassigned"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    Due Date
                  </span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatDate(task.dueDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Priority</span>
                  <PriorityBadge priority={priority} />
                </div>
              </div>
            </div>

            <SheetFooter className="px-6 py-4">
              <span className="text-xs text-muted-foreground">
                {saving ? "Saving changes..." : "Changes sync immediately"}
              </span>
              <Button asChild>
                <Link href={`/tasks/${task.id}`}>Edit &amp; Escalate</Link>
              </Button>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
