import { z } from "zod";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { UserModel } from "@/models";
import { requireApiUser } from "@/modules/auth/api-guards";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

const measurementsSchema = z.object({
  bust: z.string().trim().max(30).optional(),
  waist: z.string().trim().max(30).optional(),
  hips: z.string().trim().max(30).optional(),
  length: z.string().trim().max(30).optional(),
  shoulder: z.string().trim().max(30).optional(),
  note: z.string().trim().max(300).optional(),
});

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .transform((v) => (/^[6-9]\d{9}$/.test(v) ? `+91${v}` : v))
    .refine((v) => v === "" || /^\+[1-9]\d{7,14}$/.test(v), "Invalid phone number")
    .optional(),
  measurements: measurementsSchema.optional(),
});

export const GET = route(async () => {
  const user = await requireApiUser();
  await connectToDatabase();
  const doc = await UserModel.findById(toObjectId(user.id), {
    name: 1,
    email: 1,
    phone: 1,
    measurements: 1,
    deletionRequestedAt: 1,
  }).lean();
  return ok({
    name: doc?.name ?? user.name,
    email: doc?.email ?? user.email,
    phone: doc?.phone ?? "",
    measurements: doc?.measurements ?? {},
    deletionRequestedAt: doc?.deletionRequestedAt ?? null,
  });
});

export const PATCH = route(async (request) => {
  const user = await requireApiUser();
  const data = patchSchema.parse(await readJson(request));
  await connectToDatabase();
  const update: Record<string, unknown> = {};
  if (data.name !== undefined) update.name = data.name;
  if (data.phone !== undefined) {
    if (data.phone === "") {
      await UserModel.updateOne({ _id: toObjectId(user.id) }, { $unset: { phone: 1 } });
    } else {
      update.phone = data.phone;
    }
  }
  if (data.measurements !== undefined) update.measurements = data.measurements;
  if (Object.keys(update).length > 0) {
    await UserModel.updateOne({ _id: toObjectId(user.id) }, { $set: update });
  }
  return ok(null, "Profile updated");
});

export const DELETE = route(async () => {
  const user = await requireApiUser();
  await connectToDatabase();
  await UserModel.updateOne(
    { _id: toObjectId(user.id) },
    { $set: { deletionRequestedAt: new Date() } },
  );
  return ok(null, "Account deletion request recorded");
});
