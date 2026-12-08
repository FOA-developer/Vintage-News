import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Only a SHA-256 hash of the token is stored; the raw token exists only in the emailed link. */
const PasswordResetTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
});

// MongoDB deletes the document automatically once expiresAt passes.
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type PasswordResetTokenDoc = InferSchemaType<typeof PasswordResetTokenSchema>;
export const PasswordResetToken: Model<PasswordResetTokenDoc> =
  models.PasswordResetToken || model<PasswordResetTokenDoc>("PasswordResetToken", PasswordResetTokenSchema);
