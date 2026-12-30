import { and, desc, eq, type SQL } from "drizzle-orm";
import { db } from "../../db";
import {
  tasks,
  projects,
  teamMembers,
  callLogs,
  escalations,
  type TaskStatus,
  type TaskPriority,
} from "../../db/schema";
import { isTaskOverdue } from "../utils";
import type { z } from "zod";
import type { createTaskSchema, updateTaskSchema } from "../validators";

export interface TaskFilters {
  projectId?: string;
  assigneeId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  overdue?: boolean;
  search?: string;
}

export async function listTasks(filters: TaskFilters = {}) {
  const conditions: SQL[] = [];
  if (filters.projectId) {
    conditions.push(eq(tasks.projectId, filters.projectId));
  }
  if (filters.assigneeId) {
    conditions.push(eq(tasks.assigneeId, filters.assigneeId));
  }
  if (filters.status) {
    conditions.push(eq(tasks.status, filters.status));
  }
  if (filters.priority) {
    conditions.push(eq(tasks.priority, filters.priority));
  }

  const [rows, allProjects, allMembers] = await Promise.all([
    conditions.length > 0
      ? db
          .select()
          .from(tasks)
          .where(and(...conditions))
          .orderBy(desc(tasks.updatedAt))
      : db.select().from(tasks).orderBy(desc(tasks.updatedAt)),
    db.select().from(projects),
    db.select().from(teamMembers),
  ]);

  const projectMap = new Map(allProjects.map((p) => [p.id, p]));
  const memberMap = new Map(allMembers.map((m) => [m.id, m]));

  let enriched = rows.map((t) => {
    const project = projectMap.get(t.projectId);
    const assignee = memberMap.get(t.assigneeId);
    return {
      ...t,
      isOverdue: isTaskOverdue(t.dueDate, t.status),
      project: project ? { id: project.id, name: project.name } : null,
      assignee: assignee
        ? {
            id: assignee.id,
            name: assignee.name,
            role: assignee.role,
            slackHandle: assignee.slackHandle,
          }
        : null,
    };
  });

  if (filters.overdue) {
    enriched = enriched.filter((t) => t.isOverdue);
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    enriched = enriched.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.project?.name.toLowerCase().includes(q) ||
        t.assignee?.name.toLowerCase().includes(q)
    );
  }

  return enriched;
}

export async function getTaskById(id: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, id))
    .limit(1);

  if (!task) return null;

  const [projectRows, allMembers, callLogRows, taskEscalations] =
    await Promise.all([
      db
        .select()
        .from(projects)
        .where(eq(projects.id, task.projectId))
        .limit(1),
      db.select().from(teamMembers),
      task.callLogId
        ? db
            .select()
            .from(callLogs)
            .where(eq(callLogs.id, task.callLogId))
            .limit(1)
        : Promise.resolve([]),
      db
        .select()
        .from(escalations)
        .where(eq(escalations.taskId, id))
        .orderBy(desc(escalations.createdAt)),
    ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const project = projectRows[0] ?? null;
  const assignee = memberMap.get(task.assigneeId) ?? null;
  const originCall = callLogRows[0] ?? null;

  const enrichedEscalations = taskEscalations.map((e) => {
    const recipient = memberMap.get(e.recipientId);
    return {
      ...e,
      recipient: recipient
        ? {
            id: recipient.id,
            name: recipient.name,
            role: recipient.role,
            slackHandle: recipient.slackHandle,
          }
        : null,
    };
  });

  return {
    ...task,
    isOverdue: isTaskOverdue(task.dueDate, task.status),
    project: project
      ? { id: project.id, name: project.name, status: project.status }
      : null,
    assignee: assignee
      ? {
          id: assignee.id,
          name: assignee.name,
          role: assignee.role,
          email: assignee.email,
          slackHandle: assignee.slackHandle,
          managerId: assignee.managerId,
        }
      : null,
    callLog: originCall
      ? {
          id: originCall.id,
          callerPhone: originCall.callerPhone,
          durationSeconds: originCall.durationSeconds,
          summary: originCall.summary,
          createdAt: originCall.createdAt,
        }
      : null,
    escalations: enrichedEscalations,
  };
}

export async function createTask(input: z.infer<typeof createTaskSchema>) {
  const [created] = await db
    .insert(tasks)
    .values({
      title: input.title,
      description: input.description ?? "",
      status: input.status ?? "TODO",
      priority: input.priority ?? "MEDIUM",
      dueDate: input.dueDate ?? null,
      source: input.source ?? "WEB",
      callLogId: input.callLogId ?? null,
      projectId: input.projectId,
      assigneeId: input.assigneeId,
    })
    .returning();

  return created;
}

export async function updateTask(
  id: string,
  input: z.infer<typeof updateTaskSchema>
) {
  const updateData: Record<string, unknown> = {
    updatedAt: new Date(),
  };
  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.priority !== undefined) updateData.priority = input.priority;
  if (input.dueDate !== undefined) updateData.dueDate = input.dueDate;
  if (input.projectId !== undefined) updateData.projectId = input.projectId;
  if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;

  const [updated] = await db
    .update(tasks)
    .set(updateData)
    .where(eq(tasks.id, id))
    .returning();

  return updated ?? null;
}

export async function deleteTask(id: string) {
  const [deleted] = await db
    .delete(tasks)
    .where(eq(tasks.id, id))
    .returning();

  return deleted ?? null;
}
