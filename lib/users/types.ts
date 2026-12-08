/** Shapes shared by the Users server code and client components. */
import type { UserRole } from "@/lib/auth/roles";

export const USERS_PER_PAGE = 20;

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  posts: number;
  createdAt: string;
};

export type UserEditData = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  posts: number;
  createdAt: string;
};

export type UserOption = { id: string; name: string; email: string };
