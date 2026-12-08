import { Schema, model, models, type Model } from "mongoose";

/**
 * Site settings edited in the admin (Settings and SEO screens). A single document with _id "site".
 * Stored as a plain object; lib/settings validates it and fills in defaults.
 */
const SettingsSchema = new Schema(
  {
    _id: { type: String, default: "site" },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false },
);

export type SettingsDoc = { _id: string; data: Record<string, unknown>; updatedAt: Date };
export const Settings: Model<SettingsDoc> = models.Settings || model<SettingsDoc>("Settings", SettingsSchema);
