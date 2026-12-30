import { NextResponse } from "next/server";
import { listTasks, createTask } from "../../../lib/services/tasks.service";
import {
  createTaskSchema,
  taskPriorityValues,
  taskStatusValues,
  uuidParamSchema,
} from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";
import type { TaskPriority, TaskStatus } from "../../../db/schema";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projectIdParam = searchParams.get("projectId");
    const assigneeIdParam = searchParams.get("assigneeId");
    const statusParam = searchParams.get("status");
    const priorityParam = searchParams.get("priority");
    const overdueParam = searchParams.get("overdue");
    const searchParam = searchParams.get("search");

    const projectId = projectIdParam
      ? uuidParamSchema.parse(projectIdParam)
      : undefined;
    const assigneeId = assigneeIdParam
      ? uuidParamSchema.parse(assigneeIdParam)
      : undefined;

    const status =
      statusParam &&
      (taskStatusValues as readonly string[]).includes(statusParam)
        ? (statusParam as TaskStatus)
        : undefined;

    const priority =
      priorityParam &&
      (taskPriorityValues as readonly string[]).includes(priorityParam)
        ? (priorityParam as TaskPriority)
        : undefined;

    const overdue = overdueParam === "true";

    const data = await listTasks({
      projectId,
      assigneeId,
      status,
      priority,
      overdue,
      search: searchParam ?? undefined,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createTaskSchema.parse(body);
    const created = await createTask(parsed);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
