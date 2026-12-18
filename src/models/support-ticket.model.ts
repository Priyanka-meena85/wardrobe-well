import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const supportTicketSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    orderNumber: { type: String, trim: true, maxlength: 40 },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED"],
      default: "OPEN",
    },
    staffReply: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true, collection: "supportTickets" },
);

supportTicketSchema.index({ userId: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, createdAt: -1 });

export type SupportTicket = InferSchemaType<typeof supportTicketSchema> & {
  _id: Types.ObjectId;
};
export const SupportTicketModel = defineModel<SupportTicket>(
  "SupportTicket",
  supportTicketSchema,
);
