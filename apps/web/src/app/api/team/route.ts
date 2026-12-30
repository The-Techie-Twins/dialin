import { NextResponse } from "next/server";
import {
  listTeamMembers,
  createTeamMember,
} from "../../../lib/services/team.service";
import { createTeamMemberSchema } from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";

export async function GET() {
  try {
    const data = await listTeamMembers();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createTeamMemberSchema.parse(body);
    const created = await createTeamMember(parsed);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
