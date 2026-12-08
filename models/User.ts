import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { USER_ROLES } from "@/lib/auth/roles";
export { USER_ROLES, type UserRole } from "@/lib/auth/roles";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never selected by default and stripped from JSON: must never reach an API response.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: "author", required: true },
    avatarUrl: { type: String, default: "" },
    // Bumped on password change/reset: invalidates every existing session for this user.
    sessionVersion: { type: Number, default: 0 },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export type UserDoc = InferSchemaType<typeof UserSchema>;
export const User: Model<UserDoc> = models.User || model<UserDoc>("User", UserSchema);
