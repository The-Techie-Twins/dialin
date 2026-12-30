"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, AlertCircle } from "lucide-react";
import {
  ProjectStatusBadge,
  StatusBadge,
  PriorityBadge,
  VoiceSourceTag,
  OverdueTag,
} from "../../../components/badges";
import { UserAvatar } from "../../../components/user-avatar";
import { NewTaskModal } from "../../../components/new-task-modal";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Progress } from "../../../components/ui/progress";
import { Skeleton } from "../../../components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import { formatDate } from "../../../lib/utils";
import type { TaskPriority, TaskSource, TaskStatus } from "../../../db/schema";

interface ProjectDetailData {
  id: string;
  name: string;
  description: string;
  status: string;
  targetDate: string | null;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  overdueTasks: number;
  completionRate: number;
  owner: {
    id: string;
    name: string;
    role: string;
    email: string;
    slackHandle: string;
  } | null;
  tasks: {
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    source: TaskSource;
    isOverdue: boolean;
    assignee: {
      id: string;
      name: string;
      role: string;
      slackHandle: string;
    } | null;
  }[];
  involvedMembers: {
    id: string;
    name: string;
    role: string;
    email: string;
    slackHandle: string;
    openTasks: number;
    overdueTasks: number;
  }[];
}

const ALL = "__all__";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<ProjectDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Project not found");
      setProject(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {error || "Project not found"}
        </div>
      </div>
    );
  }

  const filteredTasks =
    statusFilter !== ALL
      ? project.tasks.filter((t) => t.status === statusFilter)
      : project.tasks;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Projects
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {project.name}
            </h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          ) : null}
        </div>

        <Button
          type="button"
          onClick={() => setNewTaskOpen(true)}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Task to Project
        </Button>
      </div>

      {/* Scoped Summary Stats */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-muted-foreground">
              Completion
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">
              {project.completionRate}%
            </p>
            <Progress value={project.completionRate} className="mt-3" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-muted-foreground">
              Open / Overdue
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">
              {project.openTasks}
              <span
                className={`ml-2 text-sm font-medium ${
                  project.overdueTasks > 0
                    ? "text-rose-700"
                    : "text-muted-foreground"
                }`}
              >
                ({project.overdueTasks} overdue)
              </span>
            </p>
            <p className="mt-1.5 text-[13px] tabular-nums text-muted-foreground">
              {project.completedTasks} of {project.totalTasks} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-muted-foreground">
              Target Date
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-foreground">
              {formatDate(project.targetDate)}
            </p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Milestone deadline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] font-medium text-muted-foreground">
              Lead Owner
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              {project.owner ? (
                <UserAvatar name={project.owner.name} size="sm" />
              ) : null}
              <p className="text-base font-semibold text-foreground">
                {project.owner?.name ?? "Unassigned"}
              </p>
            </div>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              {project.owner
                ? `${project.owner.role} · ${project.owner.slackHandle}`
                : "—"}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Main Split: Scoped Tasks & Involved Team */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border px-6 py-4">
            <CardTitle>Project Tasks ({filteredTasks.length})</CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-[145px] text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Statuses</SelectItem>
                <SelectItem value="TODO">To Do</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="BLOCKED">Blocked</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>

          {filteredTasks.length === 0 ? (
            <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
              No tasks in this view.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Task</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead className="text-right">Due</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/tasks/${task.id}`}
                          className="font-medium text-foreground hover:text-[#2563EB] hover:underline"
                        >
                          {task.title}
                        </Link>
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
                    <TableCell>
                      <div className="flex items-center gap-2 text-slate-600">
                        {task.assignee ? (
                          <UserAvatar name={task.assignee.name} size="xs" />
                        ) : null}
                        <span>{task.assignee?.name ?? "Unassigned"}</span>
                      </div>
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${
                        task.isOverdue
                          ? "font-medium text-rose-700"
                          : "text-slate-600"
                      }`}
                    >
                      {formatDate(task.dueDate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Involved Team Members */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle>
              Involved Team ({project.involvedMembers.length})
            </CardTitle>
          </CardHeader>
          <ul className="divide-y divide-border">
            {project.involvedMembers.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 px-6 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={member.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {member.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.role} · {member.slackHandle}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs tabular-nums">
                  <div className="font-medium text-foreground">
                    {member.openTasks} open
                  </div>
                  {member.overdueTasks > 0 ? (
                    <div className="font-medium text-rose-700">
                      {member.overdueTasks} overdue
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <NewTaskModal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        defaultProjectId={project.id}
        onCreated={loadProject}
      />
    </div>
  );
}
