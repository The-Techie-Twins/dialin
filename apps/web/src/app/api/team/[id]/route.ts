import { NextResponse } from "next/server";
import { updateTeamMember } from "../../../../lib/services/team.service";
import { updateTeamMemberSchema, uuidParamSchema } from "../../../../lib/validators";
import { handleApiError } from "../../../../lib/api-response";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const body = await request.json();
    const parsed = updateTeamMemberSchema.parse(body);
    const updated = await updateTeamMember(validId, parsed);
    if (!updated) {
      return NextResponse.json(
        { error: "Team member not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
