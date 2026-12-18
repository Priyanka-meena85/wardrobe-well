import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

/** Marketing consent. Nobody gets a campaign unless they are SUBSCRIBED here. */
const schema = new Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    status: { type: String, enum: ["SUBSCRIBED", "UNSUBSCRIBED"], default: "SUBSCRIBED" },
    /** Random secret in every email's unsubscribe link. */
    unsubscribeToken: { type: String, required: true },
    source: { type: String, maxlength: 40 },
    subscribedAt: { type: Date, default: Date.now },
    unsubscribedAt: { type: Date },
  },
  { timestamps: true, collection: "newsletterSubscribers" },
);
schema.index({ email: 1 }, { unique: true });
schema.index({ unsubscribeToken: 1 }, { unique: true });
schema.index({ status: 1 });

export type NewsletterSubscriber = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
export const NewsletterSubscriberModel = defineModel<NewsletterSubscriber>(
  "NewsletterSubscriber",
  schema,
);
