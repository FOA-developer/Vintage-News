import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PAGE_STATUSES = ["publish", "draft", "trash"] as const;

const PageSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    content: { type: String, default: "" },
    status: { type: String, enum: PAGE_STATUSES, default: "draft", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    seo: {
      metaTitle: { type: String, default: "", maxlength: 200 },
      metaDescription: { type: String, default: "", maxlength: 400 },
    },
  },
  { timestamps: true },
);

PageSchema.index({ status: 1 });

export type PageDoc = InferSchemaType<typeof PageSchema>;
export const Page: Model<PageDoc> = models.Page || model<PageDoc>("Page", PageSchema);
