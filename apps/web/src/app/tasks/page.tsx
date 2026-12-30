"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LayoutGrid,
  Table2,
  ExternalLink,
  Calendar,
  AlertCircle,
} from "lucide-react";
import {
  StatusBadge,
  PriorityBadge,
  VoiceSourceTag,
  OverdueTag,
} from "../../components/badges";
import { UserAvatar } from "../../components/user-avatar";
import { TaskDrawer, type TaskListItem } from "../../components/task-drawer";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Checkbox } from "../../components/ui/checkbox";
import { Label } from "../../components/ui/label";
import { Separator } from "../../components/ui/separator";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { cn, formatDate } from "../../lib/utils";
import type { TaskStatus } from "../../db/schema";

interface ProjectOption {
  id: string;
  name: string;
}

interface MemberOption {
  id: string;
  name: string;
}

const BOARD_COLUMNS: { status: TaskStatus; label: string; dot: string }[] = [
  { status: "TODO", label: "To Do", dot: "bg-slate-400" },
  { status: "IN_PROGRESS", label: "In Progress", dot: "bg-amber-500" },
  { status: "BLOCKED", label: "Blocked", dot: "bg-rose-500" },
  { status: "DONE", label: "Done", dot: "bg-emerald-500" },
];

const ALL = "__all__";

function TasksContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? "";
  const initialOverdue = searchParams.get("overdue") === "true";

  const [view, setView] = useState<"board" | "table">("board");
  const [tasks, setTasks] = useState<TaskListItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [projectId, setProjectId] = useState(ALL);
  const [assigneeId, setAssigneeId] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [overdueOnly, setOverdueOnly] = useState(initialOverdue);
  const [search, setSearch] = useState(initialSearch);

  const [selectedTask, setSelectedTask] = useState<TaskListItem | null>(null);

  useEffect(() => {
    setSearch(searchParams.get("search") ?? "");
    setOverdueOnly(searchParams.get("overdue") === "true");
  }, [searchParams]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (projectId !== ALL) params.set("projectId", projectId);
      if (assigneeId !== ALL) params.set("assigneeId", assigneeId);
      if (priority !== ALL) params.set("priority", priority);
      if (status !== ALL) params.set("status", status);
      if (overdueOnly) params.set("overdue", "true");
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/tasks?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load tasks");
      setTasks(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [projectId, assigneeId, priority, status, overdueOnly, search]);

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then((r) => r.json()),
      fetch("/api/team").then((r) => r.json()),
    ])
      .then(([pRes, tRes]) => {
        setProjects(pRes.data ?? []);
        setMembers(tRes.data ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const hasFilters =
    projectId !== ALL ||
    assigneeId !== ALL ||
    priority !== ALL ||
    status !== ALL ||
    overdueOnly ||
    Boolean(search);

  function clearFilters() {
    setProjectId(ALL);
    setAssigneeId(ALL);
    setPriority(ALL);
    setStatus(ALL);
    setOverdueOnly(false);
    setSearch("");
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Tasks
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track web and voice-logged tasks across your board or table view.
        </p>
      </div>

      {/* Toolbar: Segmented Toggle & Inline Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Tabs
              value={view}
              onValueChange={(v) => setView(v as "board" | "table")}
            >
              <TabsList>
                <TabsTrigger value="board">
                  <LayoutGrid className="h-4 w-4" />
                  Board
                </TabsTrigger>
                <TabsTrigger value="table">
                  <Table2 className="h-4 w-4" />
                  Table
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Separator
              orientation="vertical"
              className="hidden h-5 sm:inline-block"
            />

            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={assigneeId} onValueChange={setAssigneeId}>
              <SelectTrigger className="w-[165px]">
                <SelectValue placeholder="All Assignees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Assignees</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Priorities</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Statuses</SelectItem>
                <SelectItem value="TODO">To Do</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="BLOCKED">Blocked</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>

            <Label
              htmlFor="overdue-filter"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input bg-white px-3 text-[13px] font-normal text-slate-700 shadow-2xs"
            >
              <Checkbox
                id="overdue-filter"
                checked={overdueOnly}
                onCheckedChange={(checked) => setOverdueOnly(Boolean(checked))}
              />
              Overdue only
            </Label>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[13px] font-medium tabular-nums text-muted-foreground">
              {tasks.length} task{tasks.length === 1 ? "" : "s"}
            </span>
            {hasFilters ? (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={clearFilters}
                className="h-auto px-1"
              >
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {error ? (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 w-full rounded-lg" />
          ))}
        </div>
      ) : view === "board" ? (
        /* Board View */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {BOARD_COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="flex flex-col rounded-lg border border-border bg-slate-100/60"
              >
                <div className="flex items-center justify-between rounded-t-lg border-b border-border bg-white px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2 w-2 rounded-full", col.dot)} />
                    <span className="text-[13px] font-semibold text-foreground">
                      {col.label}
                    </span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-600">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-3 p-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-md border border-dashed border-slate-300 bg-white/50 px-4 py-8 text-center text-xs text-slate-400">
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <Card
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        className="group cursor-pointer rounded-lg p-4 transition-all hover:border-slate-300 hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug text-foreground group-hover:text-[#2563EB]">
                            {task.title}
                          </p>
                          <Link
                            href={`/tasks/${task.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-foreground"
                            title="Open full page"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={task.priority} />
                          {task.source === "VOICE" ? <VoiceSourceTag /> : null}
                          {task.isOverdue ? <OverdueTag /> : null}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-muted-foreground">
                          <div className="flex min-w-0 items-center gap-2">
                            {task.assignee ? (
                              <UserAvatar name={task.assignee.name} size="xs" />
                            ) : null}
                            <span className="truncate font-medium text-slate-700">
                              {task.assignee?.name ?? "Unassigned"}
                            </span>
                          </div>
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 tabular-nums",
                              task.isOverdue && "font-medium text-rose-700"
                            )}
                          >
                            <Calendar className="h-3.5 w-3.5 opacity-70" />
                            {formatDate(task.dueDate)}
                          </span>
                        </div>
                        <div className="mt-1.5 truncate text-xs text-muted-foreground">
                          {task.project?.name ?? "—"}
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <Card className="overflow-hidden">
          {tasks.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-muted-foreground">
              No tasks match the current filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Task</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Page</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((task) => (
                  <TableRow
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          {task.title}
                        </span>
                        {task.source === "VOICE" ? <VoiceSourceTag /> : null}
                        {task.isOverdue ? <OverdueTag /> : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={task.status} />
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={task.priority} />
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {task.project ? (
                        <Link
                          href={`/projects/${task.project.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-[#2563EB] hover:underline"
                        >
                          {task.project.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-slate-700">
                        {task.assignee ? (
                          <UserAvatar name={task.assignee.name} size="xs" />
                        ) : null}
                        <span>{task.assignee?.name ?? "Unassigned"}</span>
                      </div>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "tabular-nums",
                        task.isOverdue
                          ? "font-medium text-rose-700"
                          : "text-slate-600"
                      )}
                    >
                      {formatDate(task.dueDate)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/tasks/${task.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2563EB] hover:underline"
                      >
                        Open
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      <TaskDrawer
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdated={() => {
          fetchTasks();
        }}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <TasksContent />
    </Suspense>
  );
}
