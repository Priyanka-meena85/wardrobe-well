import "server-only";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AddressModel, type Address } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import type { Types } from "mongoose";
import type { z } from "zod";
import type { addressSchema } from "./schemas";

type AddressInput = z.infer<typeof addressSchema>;
const MAX_ADDRESSES = 10;

const view = (a: Address) => ({
  id: String(a._id),
  name: a.name,
  phone: a.phone,
  line1: a.line1,
  line2: a.line2 ?? undefined,
  landmark: a.landmark ?? undefined,
  city: a.city,
  state: a.state,
  pincode: a.pincode,
  isDefault: !!a.isDefault,
});

export async function listAddresses(userId: string) {
  await connectToDatabase();
  const rows = await AddressModel.find({ userId: toObjectId(userId) })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();
  return rows.map((r) => view(r));
}

async function clearDefault(userId: string, exceptId?: Types.ObjectId) {
  await AddressModel.updateMany(
    {
      userId: toObjectId(userId),
      isDefault: true,
      ...(exceptId ? { _id: { $ne: exceptId } } : {}),
    },
    { $set: { isDefault: false } },
  );
}

export async function createAddress(userId: string, input: AddressInput) {
  await connectToDatabase();
  const uid = toObjectId(userId);
  if ((await AddressModel.countDocuments({ userId: uid })) >= MAX_ADDRESSES) {
    throw new AppError("CONFLICT", `You can save up to ${MAX_ADDRESSES} addresses`);
  }
  const first = (await AddressModel.countDocuments({ userId: uid })) === 0;
  const isDefault = first || !!input.isDefault;
  if (isDefault) await clearDefault(userId);
  const doc = await AddressModel.create({ ...input, userId: uid, isDefault });
  return view(doc.toObject());
}

export async function updateAddress(userId: string, id: string, input: AddressInput) {
  await connectToDatabase();
  // userId in the filter means nobody can edit someone else's address by guessing an id.
  const doc = await AddressModel.findOneAndUpdate(
    { _id: toObjectId(id), userId: toObjectId(userId) },
    { $set: input },
    { returnDocument: "after" },
  ).lean();
  if (!doc) throw new AppError("NOT_FOUND", "Address not found");
  if (input.isDefault) await clearDefault(userId, doc._id);
  return view(doc);
}

export async function deleteAddress(userId: string, id: string) {
  await connectToDatabase();
  const r = await AddressModel.findOneAndDelete({
    _id: toObjectId(id),
    userId: toObjectId(userId),
  }).lean();
  if (!r) throw new AppError("NOT_FOUND", "Address not found");
  if (r.isDefault) {
    const next = await AddressModel.findOne({ userId: toObjectId(userId) }).sort({
      createdAt: -1,
    });
    if (next)
      await AddressModel.updateOne({ _id: next._id }, { $set: { isDefault: true } });
  }
}
