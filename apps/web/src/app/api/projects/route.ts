import { NextResponse } from "next/server";
import { listProjects, createProject } from "../../../lib/services/projects.service";
import { createProjectSchema } from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";

export async function GET() {
  try {
    const data = await listProjects();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createProjectSchema.parse(body);
    const created = await createProject(parsed);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
