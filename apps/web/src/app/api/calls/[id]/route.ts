import { NextResponse } from "next/server";
import { getCallLogById } from "../../../../lib/services/calls.service";
import { uuidParamSchema } from "../../../../lib/validators";
import { handleApiError } from "../../../../lib/api-response";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const callLog = await getCallLogById(validId);
    if (!callLog) {
      return NextResponse.json(
        { error: "Call log not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: callLog });
  } catch (error) {
    return handleApiError(error);
  }
}
