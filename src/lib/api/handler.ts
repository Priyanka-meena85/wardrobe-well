import { connection } from "next/server";
import type { NextResponse } from "next/server";
import { assertSameOrigin, failure } from "./response";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Wraps a route handler: evaluates at request time (never prerendered), blocks
 * cross-site mutations, and turns thrown errors into the standard error envelope.
 */
export function route<C = unknown>(
  fn: (request: Request, context: C) => Promise<NextResponse>,
) {
  return async (request: Request, context: C): Promise<NextResponse> => {
    // Outside the try: Next uses this call's rejection to mark the route request-time,
    // and it must not be caught and logged as an application error.
    await connection();
    try {
      if (!SAFE.has(request.method)) assertSameOrigin(request);
      return await fn(request, context);
    } catch (error) {
      return failure(error);
    }
  };
}

export const queryOf = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams);
