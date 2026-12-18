import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const wishlistSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productIds: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
  },
  { timestamps: true, collection: "wishlists" },
);
wishlistSchema.index({ userId: 1 }, { unique: true });

export type Wishlist = InferSchemaType<typeof wishlistSchema> & { _id: Types.ObjectId };
export const WishlistModel = defineModel<Wishlist>("Wishlist", wishlistSchema);
