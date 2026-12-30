import { NextResponse } from "next/server";
import {
  listEscalations,
  createEscalation,
} from "../../../lib/services/escalations.service";
import { createEscalationSchema } from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";

export async function GET() {
  try {
    const data = await listEscalations();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createEscalationSchema.parse(body);
    const created = await createEscalation(parsed);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
