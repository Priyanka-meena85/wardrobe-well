import { Schema } from "mongoose";
import { defineModel } from "./helpers";

/** Gap-free-ish sequences (order and invoice numbers) via one atomic $inc. */
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { collection: "counters" },
);
export const CounterModel = defineModel<{ _id: string; seq: number }>(
  "Counter",
  counterSchema,
);

export async function nextSequence(
  key: string,
  session?: import("mongoose").ClientSession,
): Promise<number> {
  const doc = await CounterModel.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after", session },
  ).lean();
  return doc!.seq;
}
