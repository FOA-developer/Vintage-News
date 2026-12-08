import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Only metadata is stored here; the file itself lives on Cloudinary. */
const MediaSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true, unique: true },
    alt: { type: String, default: "" },
    width: { type: Number },
    height: { type: Number },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

MediaSchema.index({ createdAt: -1 });

export type MediaDoc = InferSchemaType<typeof MediaSchema>;
export const Media: Model<MediaDoc> = models.Media || model<MediaDoc>("Media", MediaSchema);
