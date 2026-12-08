import {
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  Settings,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/admin/menu";

export const MENU_ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  posts: Newspaper,
  media: ImageIcon,
  pages: FileText,
  comments: MessageSquare,
  seo: TrendingUp,
  users: Users,
  profile: UserRound,
  settings: Settings,
};
