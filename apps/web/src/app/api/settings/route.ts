import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "../../../lib/services/settings.service";
import { updateSettingsSchema } from "../../../lib/validators";
import { handleApiError } from "../../../lib/api-response";

export async function GET() {
  try {
    const data = await getSettings();
    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.parse(body);
    const updated = await updateSettings(parsed);
    return NextResponse.json({ data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
