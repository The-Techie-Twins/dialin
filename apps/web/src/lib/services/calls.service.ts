import { desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { callLogs, tasks } from "../../db/schema";
import type { z } from "zod";
import type { createCallLogSchema } from "../validators";

export async function listCallLogs() {
  const logs = await db
    .select()
    .from(callLogs)
    .orderBy(desc(callLogs.createdAt));

  return logs.map((log) => ({
    ...log,
    actionCount: Array.isArray(log.actionsTaken) ? log.actionsTaken.length : 0,
  }));
}

export async function getCallLogById(id: string) {
  const [log] = await db
    .select()
    .from(callLogs)
    .where(eq(callLogs.id, id))
    .limit(1);

  if (!log) return null;

  const linkedTasks = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
    })
    .from(tasks)
    .where(eq(tasks.callLogId, id));

  return {
    ...log,
    actionCount: Array.isArray(log.actionsTaken) ? log.actionsTaken.length : 0,
    linkedTasks,
  };
}

export async function createCallLog(input: z.infer<typeof createCallLogSchema>) {
  const [created] = await db
    .insert(callLogs)
    .values({
      callerPhone: input.callerPhone,
      durationSeconds: input.durationSeconds ?? 0,
      summary: input.summary,
      transcript: input.transcript,
      actionsTaken: input.actionsTaken ?? [],
    })
    .returning();

  return created;
}
