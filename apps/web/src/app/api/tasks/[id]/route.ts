import { NextResponse } from "next/server";
import {
  getTaskById,
  updateTask,
  deleteTask,
} from "../../../../lib/services/tasks.service";
import { updateTaskSchema, uuidParamSchema } from "../../../../lib/validators";
import { handleApiError } from "../../../../lib/api-response";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const task = await getTaskById(validId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ data: task });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const body = await request.json();
    const parsed = updateTaskSchema.parse(body);
    const updated = await updateTask(validId, parsed);
    if (!updated) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const deleted = await deleteTask(validId);
    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ data: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
