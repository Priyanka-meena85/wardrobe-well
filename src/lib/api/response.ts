import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";

/** Standard envelope: { success, data, message } or { success, error: { code, message } }. */
export function ok<T>(data: T, message = "Request completed successfully", status = 200) {
  return NextResponse.json({ success: true, data, message }, { status });
}

export function created<T>(data: T, message = "Created successfully") {
  return ok(data, message, 201);
}

export function failure(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "The request contains invalid data",
          details: error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
      },
      { status: 422 },
    );
  }
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: { code: error.code, message: error.message, details: error.details },
      },
      { status: error.status },
    );
  }
  // Never leak internals. Sentry capture is wired in the monitoring milestone.
  console.error("Unhandled API error", error);
  return NextResponse.json(
    {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    },
    { status: 500 },
  );
}

/** Parse a JSON body, turning malformed JSON into a validation error rather than a 500. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
}

/**
 * CSRF defence in depth for cookie-authenticated mutations: when the browser
 * sends an Origin header it must match this site. SameSite=Lax cookies are the
 * primary defence; this blocks cross-site form posts from older browsers.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("FORBIDDEN", "Invalid request origin");
  }
  if (originHost !== host) throw new AppError("FORBIDDEN", "Cross-site request blocked");
}
