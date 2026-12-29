import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (error instanceof Error) {
    // PostgreSQL unique violation or FK error
    const pgCode = (error as { code?: string }).code;
    if (pgCode === "23505") {
      return NextResponse.json(
        { error: "A record with this unique value already exists." },
        { status: 409 }
      );
    }
    if (pgCode === "23503") {
      return NextResponse.json(
        { error: "Referenced record does not exist." },
        { status: 400 }
      );
    }
    if (error.message.includes("not found")) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("[API Error]", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
