import { desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { projects, tasks, teamMembers, type Project } from "../../db/schema";
import { isTaskOverdue } from "../utils";
import type { z } from "zod";
import type { createProjectSchema, updateProjectSchema } from "../validators";

export interface ProjectWithMetrics extends Project {
  owner: {
    id: string;
    name: string;
    role: string;
    slackHandle: string;
  } | null;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  overdueTasks: number;
  completionRate: number;
}

export async function listProjects(): Promise<ProjectWithMetrics[]> {
  const [allProjects, allMembers, allTasks] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(teamMembers),
    db.select().from(tasks),
  ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));

  return allProjects.map((project) => {
    const projectTasks = allTasks.filter((t) => t.projectId === project.id);
    const totalTasks = projectTasks.length;
    const completedTasks = projectTasks.filter((t) => t.status === "DONE").length;
    const openTasks = totalTasks - completedTasks;
    const overdueTasks = projectTasks.filter((t) =>
      isTaskOverdue(t.dueDate, t.status)
    ).length;
    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const owner = memberMap.get(project.ownerId);

    return {
      ...project,
      owner: owner
        ? {
            id: owner.id,
            name: owner.name,
            role: owner.role,
            slackHandle: owner.slackHandle,
          }
        : null,
      totalTasks,
      completedTasks,
      openTasks,
      overdueTasks,
      completionRate,
    };
  });
}

export async function getProjectById(id: string) {
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (!project) return null;

  const [projectTasks, allMembers] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, id))
      .orderBy(desc(tasks.updatedAt)),
    db.select().from(teamMembers),
  ]);

  const memberMap = new Map(allMembers.map((m) => [m.id, m]));
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter((t) => t.status === "DONE").length;
  const openTasks = totalTasks - completedTasks;
  const overdueTasks = projectTasks.filter((t) =>
    isTaskOverdue(t.dueDate, t.status)
  ).length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const owner = memberMap.get(project.ownerId) ?? null;

  // Involved members: owner + unique assignees
  const involvedIds = new Set<string>([project.ownerId]);
  for (const t of projectTasks) {
    involvedIds.add(t.assigneeId);
  }

  const involvedMembers = Array.from(involvedIds)
    .map((mid) => memberMap.get(mid))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => {
      const mTasks = projectTasks.filter((t) => t.assigneeId === m.id);
      return {
        id: m.id,
        name: m.name,
        role: m.role,
        email: m.email,
        slackHandle: m.slackHandle,
        openTasks: mTasks.filter((t) => t.status !== "DONE").length,
        overdueTasks: mTasks.filter((t) => isTaskOverdue(t.dueDate, t.status))
          .length,
      };
    });

  const enrichedTasks = projectTasks.map((t) => {
    const assignee = memberMap.get(t.assigneeId);
    return {
      ...t,
      isOverdue: isTaskOverdue(t.dueDate, t.status),
      project: { id: project.id, name: project.name },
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

  return {
    ...project,
    owner: owner
      ? {
          id: owner.id,
          name: owner.name,
          role: owner.role,
          email: owner.email,
          slackHandle: owner.slackHandle,
        }
      : null,
    totalTasks,
    completedTasks,
    openTasks,
    overdueTasks,
    completionRate,
    tasks: enrichedTasks,
    involvedMembers,
  };
}

export async function createProject(input: z.infer<typeof createProjectSchema>) {
  const [created] = await db
    .insert(projects)
    .values({
      name: input.name,
      description: input.description ?? "",
      status: input.status ?? "ACTIVE",
      ownerId: input.ownerId,
      targetDate: input.targetDate ?? null,
    })
    .returning();

  return created;
}

export async function updateProject(
  id: string,
  input: z.infer<typeof updateProjectSchema>
) {
  const updateData: Record<string, unknown> = {
    updatedAt: new Date(),
  };
  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.ownerId !== undefined) updateData.ownerId = input.ownerId;
  if (input.targetDate !== undefined) updateData.targetDate = input.targetDate;

  const [updated] = await db
    .update(projects)
    .set(updateData)
    .where(eq(projects.id, id))
    .returning();

  return updated ?? null;
}
