import { NextResponse } from "next/server";
import { listCallLogs, createCallLog } from "../../../lib/services/calls.service";
import { createCallLogSchema } from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";

export async function GET() {
  try {
    const data = await listCallLogs();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createCallLogSchema.parse(body);
    const created = await createCallLog(parsed);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
