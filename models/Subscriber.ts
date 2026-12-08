import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Newsletter sign-ups from the public site. */
const SubscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    source: { type: String, default: "website" },
  },
  { timestamps: true },
);

export type SubscriberDoc = InferSchemaType<typeof SubscriberSchema>;
export const Subscriber: Model<SubscriberDoc> = models.Subscriber || model<SubscriberDoc>("Subscriber", SubscriberSchema);
