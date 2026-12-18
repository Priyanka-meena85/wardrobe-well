import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** A tax invoice is a legal record: written once at confirmation and never edited. */
const invoiceSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issuedAt: { type: Date, required: true },
    seller: { name: String, gstin: String, address: String },
    billTo: {
      name: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
    },
    lines: [
      {
        name: String,
        sku: String,
        hsn: String,
        quantity: Number,
        unitPrice: Number,
        discount: Number,
        taxableValue: Number,
        taxRateBps: Number,
        cgst: Number,
        sgst: Number,
        igst: Number,
        total: Number,
        _id: false,
      },
    ],
    shipping: Number,
    codFee: Number,
    total: { type: Number, required: true },
    intraState: { type: Boolean, required: true },
  },
  { timestamps: true, collection: "invoices" },
);
invoiceSchema.index({ invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ orderId: 1 }, { unique: true });

export type Invoice = InferSchemaType<typeof invoiceSchema> & { _id: Types.ObjectId };
export const InvoiceModel = defineModel<Invoice>("Invoice", invoiceSchema);
