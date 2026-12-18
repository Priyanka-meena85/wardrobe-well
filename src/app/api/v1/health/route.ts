import { connection } from "next/server";
import { ok, failure } from "@/lib/api/response";
import { pingDatabase } from "@/lib/db/mongoose";

export async function GET() {
  await connection(); // always evaluated at request time, never prerendered
  try {
    const database = await pingDatabase();
    return ok({ status: database ? "ok" : "degraded", database });
  } catch (error) {
    return failure(error);
  }
}
