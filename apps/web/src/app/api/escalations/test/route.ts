import { NextResponse } from "next/server";
import { triggerTestSlackAlert } from "../../../../lib/services/escalations.service";
import { handleApiError } from "../../../../lib/api-response";

export async function POST() {
  try {
    const result = await triggerTestSlackAlert();
    return NextResponse.json(result, { status: result.ok ? 200 : 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
