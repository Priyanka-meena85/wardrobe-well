import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/**
 * One cart per signed-in user, or one per guest cookie. Prices are NOT stored: the cart
 * always re-prices from the catalogue, so a price change can never be sold at the old
 * price. `priceAtAdd` exists only to tell the customer something changed.
 */
const cartSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    /** HMAC of the guest cookie token. The raw token only lives in the browser. */
    guestTokenHash: { type: String },
    lines: {
      type: [
        new Schema(
          {
            variantId: {
              type: Schema.Types.ObjectId,
              ref: "ProductVariant",
              required: true,
            },
            quantity: {
              type: Number,
              required: true,
              min: 1,
              max: 10,
              validate: Number.isInteger,
            },
            priceAtAdd: { type: Number, required: true, min: 0 },
            addedAt: { type: Date, default: Date.now },
            customisation: { type: Schema.Types.Mixed },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    couponCode: { type: String, trim: true, uppercase: true, maxlength: 30 },
    /** Set once a "you left something behind" email has been queued for this bag. */
    abandonedReminderAt: { type: Date },
    /** Guest carts vanish after inactivity (TTL index). Null for user carts. */
    expiresAt: { type: Date },
  },
  { timestamps: true, collection: "carts" },
);

cartSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } },
);
cartSchema.index(
  { guestTokenHash: 1 },
  { unique: true, partialFilterExpression: { guestTokenHash: { $type: "string" } } },
);
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type Cart = InferSchemaType<typeof cartSchema> & { _id: Types.ObjectId };
export const CartModel = defineModel<Cart>("Cart", cartSchema);
