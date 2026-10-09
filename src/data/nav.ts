import {
  CalendarDays,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  ListTodo,
  NotebookPen,
  Repeat,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  /** i18n anahtarı */
  labelKey?: string;
  icon: LucideIcon;
  route: string;
}

export const MAIN_NAV: NavItem[] = [
  { id: "dashboard", label: "Genel Bakış", labelKey: "nav.dashboard", icon: LayoutDashboard, route: "/dashboard" },
  { id: "calendar", label: "Takvim", labelKey: "nav.calendar", icon: CalendarDays, route: "/calendar" },
  { id: "tasks", label: "Görevlerim", labelKey: "nav.tasks", icon: ListTodo, route: "/tasks" },
  { id: "inbox", label: "Gelen Kutusu", labelKey: "nav.inbox", icon: Inbox, route: "/inbox" },
  { id: "notes", label: "Notlarım", labelKey: "nav.notes", icon: NotebookPen, route: "/notes" },
  { id: "study", label: "Çalışma Planım", labelKey: "nav.study", icon: GraduationCap, route: "/study" },
  { id: "cards", label: "Çalışma Kartları", labelKey: "nav.cards", icon: Layers, route: "/cards" },
  { id: "habits", label: "Alışkanlıklar", labelKey: "nav.habits", icon: Repeat, route: "/habits" },
];

export const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Genel Bakış",
  "/calendar": "Takvim",
  "/tasks": "Görevlerim",
  "/inbox": "Gelen Kutusu",
  "/notes": "Notlarım",
  "/study": "Çalışma Planım",
  "/cards": "Çalışma Kartları",
  "/habits": "Alışkanlıklar",
  "/settings": "Ayarlar",
};
