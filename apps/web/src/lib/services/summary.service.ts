import { desc } from "drizzle-orm";
import { db } from "../../db";
import {
  projects,
  tasks,
  teamMembers,
  callLogs,
  escalations,
} from "../../db/schema";
import { isTaskOverdue } from "../utils";

export interface ActivityFeedItem {
  id: string;
  type: "TASK_VOICE" | "TASK_UPDATE" | "SLACK_ALERT" | "CALL";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  timestamp: string;
}

export async function getWorkspaceSummary() {
  const [allProjects, allTasks, allMembers] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(tasks).orderBy(desc(tasks.updatedAt)),
    db.select().from(teamMembers),
  ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const projectMap = new Map(allProjects.map((p) => [p.id, p]));

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === "DONE").length;
  const openTasks = totalTasks - completedTasks;
  const overdueTasksList = allTasks.filter((t) =>
    isTaskOverdue(t.dueDate, t.status)
  );
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const activeProjectsCount = allProjects.filter(
    (p) => p.status !== "COMPLETED"
  ).length;

  // Group overdue tasks by assignee (concise for LLM voice agent read-aloud)
  const overdueMap = new Map<
    string,
    {
      assigneeId: string;
      assigneeName: string;
      slackHandle: string;
      role: string;
      overdueCount: number;
      tasks: {
        id: string;
        title: string;
        projectName: string;
        priority: string;
        status: string;
        dueDate: string | null;
      }[];
    }
  >();

  for (const t of overdueTasksList) {
    const member = memberMap.get(t.assigneeId);
    const project = projectMap.get(t.projectId);
    const key = t.assigneeId;
    if (!overdueMap.has(key)) {
      overdueMap.set(key, {
        assigneeId: key,
        assigneeName: member?.name ?? "Unassigned",
        slackHandle: member?.slackHandle ?? "",
        role: member?.role ?? "",
        overdueCount: 0,
        tasks: [],
      });
    }
    const entry = overdueMap.get(key)!;
    entry.overdueCount += 1;
    entry.tasks.push({
      id: t.id,
      title: t.title,
      projectName: project?.name ?? "Unknown Project",
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    });
  }

  const projectProgress = allProjects.map((p) => {
    const pTasks = allTasks.filter((t) => t.projectId === p.id);
    const pDone = pTasks.filter((t) => t.status === "DONE").length;
    const pOpen = pTasks.length - pDone;
    const pOverdue = pTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status)
    ).length;
    const owner = memberMap.get(p.ownerId);

    return {
      id: p.id,
      name: p.name,
      status: p.status,
      leadName: owner?.name ?? "Unassigned",
      totalTasks: pTasks.length,
      completedTasks: pDone,
      openTasks: pOpen,
      overdueTasks: pOverdue,
      completionRate:
        pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0,
      targetDate: p.targetDate ? p.targetDate.toISOString() : null,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    stats: {
      completionRate,
      totalTasks,
      completedTasks,
      openTasks,
      overdueTasks: overdueTasksList.length,
      activeProjects: activeProjectsCount,
    },
    overdueByAssignee: Array.from(overdueMap.values()).sort(
      (a, b) => b.overdueCount - a.overdueCount
    ),
    projects: projectProgress,
  };
}

export async function getRecentActivity(limit = 10): Promise<ActivityFeedItem[]> {
  const [recentTasks, recentCalls, recentEscalations, allMembers, allTasks] =
    await Promise.all([
      db.select().from(tasks).orderBy(desc(tasks.updatedAt)).limit(10),
      db.select().from(callLogs).orderBy(desc(callLogs.createdAt)).limit(5),
      db
        .select()
        .from(escalations)
        .orderBy(desc(escalations.createdAt))
        .limit(5),
      db.select().from(teamMembers),
      db.select({ id: tasks.id, title: tasks.title }).from(tasks),
    ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const taskMap = new Map(allTasks.map((t) => [t.id, t]));

  const items: ActivityFeedItem[] = [];

  for (const t of recentTasks) {
    const assignee = memberMap.get(t.assigneeId);
    items.push({
      id: `task-${t.id}`,
      type: t.source === "VOICE" ? "TASK_VOICE" : "TASK_UPDATE",
      title: t.title,
      subtitle:
        t.source === "VOICE"
          ? `Logged via voice hotline · Assigned to ${assignee?.name ?? "Unassigned"}`
          : `Status: ${t.status.replace("_", " ")} · ${assignee?.name ?? "Unassigned"}`,
      href: `/tasks/${t.id}`,
      badge: t.source === "VOICE" ? "Voice" : t.status.replace("_", " "),
      timestamp: t.updatedAt.toISOString(),
    });
  }

  for (const e of recentEscalations) {
    const recipient = memberMap.get(e.recipientId);
    const task = taskMap.get(e.taskId);
    items.push({
      id: `esc-${e.id}`,
      type: "SLACK_ALERT",
      title: `Slack Level ${e.level} alert to ${recipient?.slackHandle ?? "team"}`,
      subtitle: task ? `Task: ${task.title}` : e.message,
      href: `/tasks/${e.taskId}`,
      badge: e.status,
      timestamp: e.createdAt.toISOString(),
    });
  }

  for (const c of recentCalls) {
    const count = Array.isArray(c.actionsTaken) ? c.actionsTaken.length : 0;
    items.push({
      id: `call-${c.id}`,
      type: "CALL",
      title: `Hotline call from ${c.callerPhone}`,
      subtitle: `${c.summary.slice(0, 95)}${c.summary.length > 95 ? "…" : ""}`,
      href: `/activity/calls/${c.id}`,
      badge: `${count} action${count === 1 ? "" : "s"}`,
      timestamp: c.createdAt.toISOString(),
    });
  }

  return items
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, limit);
}
