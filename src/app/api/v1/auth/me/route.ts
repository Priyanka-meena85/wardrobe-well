import { connection } from "next/server";
import { failure, ok } from "@/lib/api/response";
import { requireApiUser } from "@/modules/auth/api-guards";

export async function GET() {
  await connection();
  try {
    const user = await requireApiUser();
    return ok({ user });
  } catch (error) {
    return failure(error);
  }
}
