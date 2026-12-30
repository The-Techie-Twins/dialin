import { NextResponse } from "next/server";
import {
  getWorkspaceSummary,
  getRecentActivity,
} from "../../../lib/services/summary.service";
import { handleApiError } from "../../../lib/api-response";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeActivity = searchParams.get("includeActivity") === "true";

    const summary = await getWorkspaceSummary();
    if (includeActivity) {
      const recentActivity = await getRecentActivity(12);
      return NextResponse.json({ ...summary, recentActivity });
    }

    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
