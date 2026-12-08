import { can, type UserRole } from "@/lib/auth/roles";
import type { PostStatus } from "@/models/Post";

type Actor = { id: string; role: UserRole };
type PostLike = { author: string | null; status: PostStatus };

/**
 * WordPress-style rules:
 * - editors/admins can edit any post;
 * - authors can edit their own posts, but not once they are published (they can't publish).
 */
export function canEditPost(user: Actor, post: PostLike): boolean {
  if (!can(user.role, "edit_posts")) return false;
  const own = post.author === user.id;
  if (!own && !can(user.role, "edit_others_posts")) return false;
  if (post.status === "publish" && !can(user.role, "publish_posts")) return false;
  if (post.status === "trash" && !own && !can(user.role, "delete_others_posts")) return false;
  return true;
}

export function canDeletePost(user: Actor, post: PostLike): boolean {
  const own = post.author === user.id;
  if (!can(user.role, "delete_posts")) return false;
  if (!own && !can(user.role, "delete_others_posts")) return false;
  if (post.status === "publish" && !can(user.role, "publish_posts")) return false;
  return true;
}
