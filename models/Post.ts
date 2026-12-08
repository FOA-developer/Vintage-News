import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const POST_STATUSES = ["publish", "draft", "pending", "trash"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const POST_VISIBILITIES = ["public", "private"] as const;

const ImageSchema = new Schema(
  {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
    alt: { type: String, default: "" },
  },
  { _id: false },
);

const PostSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    content: { type: String, default: "" }, // sanitized HTML (sanitized before save, Phase 4)
    excerpt: { type: String, default: "" },
    featuredImage: { type: ImageSchema, default: () => ({}) },
    status: { type: String, enum: POST_STATUSES, default: "draft", required: true },
    // "private": only visible to logged-in editors/admins. A published post with a future
    // publishedAt is "scheduled" and stays hidden on the site until that time.
    visibility: { type: String, enum: POST_VISIBILITIES, default: "public" },
    // Status to restore to when a post is taken out of Trash.
    statusBeforeTrash: { type: String, enum: POST_STATUSES, default: null },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    tags: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    publishedAt: { type: Date, default: null },
    seo: {
      metaTitle: { type: String, default: "" },
      metaDescription: { type: String, default: "" },
    },
    isFeatured: { type: Boolean, default: false },
    isBreaking: { type: Boolean, default: false },
  },
  { timestamps: true }, // createdAt, updatedAt
);

// Indexes for ~20,000 posts (slug unique index is declared on the field above).
PostSchema.index({ status: 1, publishedAt: -1 }); // homepage, latest news, admin status filters
PostSchema.index({ categories: 1, status: 1, publishedAt: -1 }); // category pages and blocks
PostSchema.index({ tags: 1 }); // tag pages
PostSchema.index({ title: "text" }); // admin search
PostSchema.index({ status: 1, createdAt: -1 }); // admin list (All / Drafts / Pending / Trash views)
PostSchema.index({ author: 1, createdAt: -1 }); // admin list for authors ("Mine")

export type PostDoc = InferSchemaType<typeof PostSchema>;
export const Post: Model<PostDoc> = models.Post || model<PostDoc>("Post", PostSchema);
