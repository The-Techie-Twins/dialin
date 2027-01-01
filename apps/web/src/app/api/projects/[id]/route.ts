import { NextResponse } from "next/server";
import { getProjectById, updateProject } from "../../../../lib/services/projects.service";
import { updateProjectSchema, uuidParamSchema } from "../../../../lib/validators";
import { handleApiError } from "../../../../lib/api-response";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const project = await getProjectById(validId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ data: project });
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
    const parsed = updateProjectSchema.parse(body);
    const updated = await updateProject(validId, parsed);
    if (!updated) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
