import { asc, eq } from "drizzle-orm";
import { db } from "../../db";
import { teamMembers, tasks, type TeamMember } from "../../db/schema";
import { isTaskOverdue } from "../utils";
import type { z } from "zod";
import type {
  createTeamMemberSchema,
  updateTeamMemberSchema,
} from "../validators";

export interface TeamMemberWithCounts extends TeamMember {
  manager: {
    id: string;
    name: string;
    role: string;
  } | null;
  openTasks: number;
  overdueTasks: number;
}

export async function listTeamMembers(): Promise<TeamMemberWithCounts[]> {
  const [allMembers, allTasks] = await Promise.all([
    db.select().from(teamMembers).orderBy(asc(teamMembers.name)),
    db.select().from(tasks),
  ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));

  return allMembers.map((member) => {
    const memberTasks = allTasks.filter((t) => t.assigneeId === member.id);
    const openTasks = memberTasks.filter((t) => t.status !== "DONE").length;
    const overdueTasks = memberTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status)
    ).length;
    const manager = member.managerId ? memberMap.get(member.managerId) : null;

    return {
      ...member,
      manager: manager
        ? { id: manager.id, name: manager.name, role: manager.role }
        : null,
      openTasks,
      overdueTasks,
    };
  });
}

export async function createTeamMember(
  input: z.infer<typeof createTeamMemberSchema>
) {
  const [created] = await db
    .insert(teamMembers)
    .values({
      name: input.name,
      role: input.role,
      email: input.email.toLowerCase(),
      phone: input.phone,
      slackHandle: input.slackHandle.startsWith("@")
        ? input.slackHandle
        : `@${input.slackHandle}`,
      managerId: input.managerId ?? null,
      avatarUrl: input.avatarUrl ?? null,
    })
    .returning();

  return created;
}

export async function updateTeamMember(
  id: string,
  input: z.infer<typeof updateTeamMemberSchema>
) {
  const updateData: Record<string, unknown> = {};
  if (input.name !== undefined) updateData.name = input.name;
  if (input.role !== undefined) updateData.role = input.role;
  if (input.email !== undefined) updateData.email = input.email.toLowerCase();
  if (input.phone !== undefined) updateData.phone = input.phone;
  if (input.slackHandle !== undefined) {
    updateData.slackHandle = input.slackHandle.startsWith("@")
      ? input.slackHandle
      : `@${input.slackHandle}`;
  }
  if (input.managerId !== undefined) {
    updateData.managerId = input.managerId === id ? null : input.managerId;
  }
  if (input.avatarUrl !== undefined) updateData.avatarUrl = input.avatarUrl;

  const [updated] = await db
    .update(teamMembers)
    .set(updateData)
    .where(eq(teamMembers.id, id))
    .returning();

  return updated ?? null;
}
