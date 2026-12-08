import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const TagSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
  },
  { timestamps: true },
);

// Tag autocomplete in the post editor searches by name prefix.
TagSchema.index({ name: 1 });

export type TagDoc = InferSchemaType<typeof TagSchema>;
export const Tag: Model<TagDoc> = models.Tag || model<TagDoc>("Tag", TagSchema);
