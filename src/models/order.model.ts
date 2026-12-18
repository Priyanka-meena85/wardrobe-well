import { Schema, type InferSchemaType, type Types } from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/modules/orders/constants";
import { defineModel } from "./helpers";

const itemSchema = new Schema(
  {
    variantId: { type: Schema.Types.ObjectId, ref: "ProductVariant", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    /** Snapshot: later catalogue edits never change a placed order. */
    name: { type: String, required: true },
    sku: { type: String, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    imagePublicId: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    mrp: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0 },
    /** Amount paid for this line after discount, GST included. */
    net: { type: Number, required: true, min: 0 },
    taxRateBps: { type: Number, required: true, min: 0 },
    taxIncluded: { type: Number, required: true, min: 0 },
    hsn: { type: String },
    returnedQuantity: { type: Number, default: 0, min: 0 },
    customisation: { type: Schema.Types.Mixed },
  },
  { _id: true },
);

const addressSnapshot = new Schema(
  {
    name: String,
    phone: String,
    line1: String,
    line2: String,
    landmark: String,
    city: String,
    state: String,
    pincode: String,
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ORDER_STATUSES, required: true },
    paymentMethod: { type: String, enum: ["ONLINE", "COD"], required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, required: true },
    items: { type: [itemSchema], validate: (v: unknown[]) => v.length > 0 },
    shippingAddress: { type: addressSnapshot, required: true },
    pricing: {
      mrpTotal: Number,
      subtotal: Number,
      couponDiscount: Number,
      shipping: Number,
      codFee: Number,
      total: Number,
      taxIncluded: Number,
    },
    couponCode: { type: String },
    /** Same key twice returns the first order: a double-click or retry cannot create two. */
    idempotencyKey: { type: String, required: true },
    cartId: { type: Schema.Types.ObjectId, ref: "Cart" },
    amountRefunded: { type: Number, default: 0, min: 0 },
    timeline: {
      type: [
        new Schema(
          {
            status: { type: String, required: true },
            at: { type: Date, default: Date.now },
            by: { type: Schema.Types.ObjectId, ref: "User" },
            note: { type: String, maxlength: 300 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    confirmedAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, maxlength: 300 },
    expiresAt: { type: Date },
  },
  { timestamps: true, collection: "orders" },
);

orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ status: 1, expiresAt: 1 });

export type Order = InferSchemaType<typeof orderSchema> & { _id: Types.ObjectId };
export const OrderModel = defineModel<Order>("Order", orderSchema);
