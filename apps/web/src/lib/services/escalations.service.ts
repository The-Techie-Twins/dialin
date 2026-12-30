import { desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { escalations, tasks, teamMembers, projects } from "../../db/schema";
import { sendSlackAlert, sendTestSlackAlert } from "../slack";
import type { z } from "zod";
import type { createEscalationSchema } from "../validators";

export async function listEscalations() {
  const [allEscalations, allTasks, allMembers] = await Promise.all([
    db.select().from(escalations).orderBy(desc(escalations.createdAt)),
    db.select().from(tasks),
    db.select().from(teamMembers),
  ]);

  const taskMap = new Map(allTasks.map((t) => [t.id, t]));
  const memberMap = new Map(allMembers.map((m) => [m.id, m]));

  return allEscalations.map((e) => {
    const task = taskMap.get(e.taskId);
    const recipient = memberMap.get(e.recipientId);
    return {
      ...e,
      task: task
        ? { id: task.id, title: task.title, status: task.status }
        : null,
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
}

function resolveEscalationRecipient(
  assigneeId: string,
  level: number,
  allMembers: (typeof teamMembers.$inferSelect)[]
) {
  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const assignee = memberMap.get(assigneeId);
  if (!assignee) return allMembers[0] ?? null;

  if (level === 1) {
    return assignee;
  }

  if (level === 2) {
    if (assignee.managerId && memberMap.has(assignee.managerId)) {
      return memberMap.get(assignee.managerId)!;
    }
    const lead = allMembers.find((m) =>
      m.role.toLowerCase().includes("lead")
    );
    return lead ?? assignee;
  }

  // Level 3: HR / top of chain
  const hr = allMembers.find(
    (m) =>
      m.role.toLowerCase().includes("hr") ||
      m.role.toLowerCase().includes("people") ||
      m.role.toLowerCase().includes("executive")
  );
  if (hr) return hr;

  let current = assignee;
  const visited = new Set<string>([current.id]);
  while (current.managerId && memberMap.has(current.managerId)) {
    if (visited.has(current.managerId)) break;
    visited.add(current.managerId);
    current = memberMap.get(current.managerId)!;
  }
  return current;
}

export async function createEscalation(
  input: z.infer<typeof createEscalationSchema>
) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, input.taskId))
    .limit(1);

  if (!task) {
    throw new Error("Task not found");
  }

  const [allMembers, projectRows] = await Promise.all([
    db.select().from(teamMembers),
    db
      .select()
      .from(projects)
      .where(eq(projects.id, task.projectId))
      .limit(1),
  ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const recipient = input.recipientId
    ? memberMap.get(input.recipientId) ?? null
    : resolveEscalationRecipient(task.assigneeId, input.level, allMembers);

  if (!recipient) {
    throw new Error("Escalation recipient not found");
  }

  const projectName = projectRows[0]?.name ?? "Unknown Project";

  // Send to Slack (or log PENDING if webhook is unset)
  const delivery = await sendSlackAlert({
    taskId: task.id,
    taskTitle: task.title,
    taskPriority: task.priority,
    taskStatus: task.status,
    projectName,
    recipientName: recipient.name,
    recipientSlackHandle: recipient.slackHandle,
    level: input.level,
    message: input.message,
  });

  const [created] = await db
    .insert(escalations)
    .values({
      taskId: task.id,
      recipientId: recipient.id,
      level: input.level,
      message: input.message,
      status: delivery.status,
      slackResponse: delivery.slackResponse,
    })
    .returning();

  return {
    ...created,
    task: { id: task.id, title: task.title, status: task.status },
    recipient: {
      id: recipient.id,
      name: recipient.name,
      role: recipient.role,
      slackHandle: recipient.slackHandle,
    },
  };
}

export async function triggerTestSlackAlert() {
  return sendTestSlackAlert();
}
