import {
  CalendarDays,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  ListTodo,
  Mic,
  MoreHorizontal,
  NotebookPen,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { MAIN_NAV } from "../../data/nav";
import { CATEGORIES, type CategoryId } from "../../data/categories";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import { PrimaryButton } from "../ui/PrimaryButton";
import { useAuth } from "../../auth/AuthContext";
import { useI18n } from "../../i18n";
import { AREA_IDS, activeAreaFromHash, useAreaCounts } from "../../lib/areas";

const TAB_ITEMS: { id: string; label: string; labelKey?: string; icon: typeof LayoutDashboard; route: string }[] = [
  { id: "dashboard", label: "Genel Bakış", labelKey: "nav.dashboard", icon: LayoutDashboard, route: "/dashboard" },
  { id: "calendar", label: "Takvim", labelKey: "nav.calendar", icon: CalendarDays, route: "/calendar" },
  { id: "tasks", label: "Görevler", labelKey: "nav.tasks", icon: ListTodo, route: "/tasks" },
  { id: "notes", label: "Notlarım", labelKey: "nav.notes", icon: NotebookPen, route: "/notes" },
];

export function MobileTabBar({
  current,
  onNavigate,
  onOpenMore,
}: {
  current: string;
  onNavigate: (route: string) => void;
  onOpenMore: () => void;
}) {
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <div className="grid h-16 grid-cols-5">
        {TAB_ITEMS.map((tab) => {
          const active = current === tab.route;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.route)}
              className="flex flex-col items-center justify-center gap-1"
            >
              <Icon
                className={cn(
                  "h-[20px] w-[20px]",
                  active ? "text-brand" : "text-ink-soft",
                )}
              />
              <span
                className={cn(
                  "text-[10.5px]",
                  active ? "font-semibold text-brand" : "text-ink-soft",
                )}
              >
                {tab.labelKey ? t(tab.labelKey) : tab.label}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenMore}
          className="flex flex-col items-center justify-center gap-1"
        >
          <MoreHorizontal className="h-[20px] w-[20px] text-ink-soft" />
          <span className="text-[10.5px] text-ink-soft">{t("nav.more")}</span>
        </button>
      </div>
    </nav>
  );
}

export function MobileDrawer({
  open,
  current,
  onClose,
  onNavigate,
  onNewTask,
  onHelp,
  onVoicePlan,
}: {
  open: boolean;
  current: string;
  onClose: () => void;
  onNavigate: (route: string) => void;
  onNewTask: () => void;
  onHelp: () => void;
  onVoicePlan: () => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const counts = useAreaCounts();
  const activeArea = activeAreaFromHash();
  if (!open) return null;

  const go = (route: string) => {
    onNavigate(route);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="qd-fade-in absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="qd-drawer-in absolute inset-y-0 left-0 flex w-[280px] flex-col overflow-y-auto border-r border-line bg-sidebar p-4">
        <div className="flex h-12 items-center justify-between">
          <Logo />
          <button
            type="button"
            aria-label="Menüyü kapat"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft hover:bg-surface-2 hover:text-ink"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <PrimaryButton className="mt-2 w-full" onClick={() => { onClose(); onNewTask(); }}>
          <Plus className="h-4 w-4" />
          {t("nav.newTask")}
        </PrimaryButton>

        <nav className="mt-5 space-y-0.5">
          {MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = current === item.route;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.route)}
                className={cn(
                  "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-soft text-brand-ink"
                    : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" />
                {item.labelKey ? t(item.labelKey) : item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => { onClose(); onVoicePlan(); }}
            className="mt-1.5 flex h-10 w-full items-center gap-2.5 rounded-[10px] bg-brand-soft/70 px-3 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-soft"
          >
            <Mic className="h-[17px] w-[17px] shrink-0" />
            {t("nav.voicePlan")}
          </button>
        </nav>

        <div className="my-4 h-px bg-line" />

        <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-soft">
          {t("nav.spaces")}
        </p>
        <div className="space-y-0.5">
          {AREA_IDS.map((id: CategoryId) => {
            const active = activeArea === id && current === "/tasks";
            return (
              <button
                key={id}
                type="button"
                onClick={() => go(active ? "/tasks" : `/tasks?alan=${id}`)}
                className={cn(
                  "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm transition-colors",
                  active
                    ? "bg-brand-soft/70 font-medium text-brand-ink"
                    : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                )}
              >
                <span
                  className={cn("h-2 w-2 shrink-0 rounded-full", CATEGORIES[id].dot)}
                />
                <span className="flex-1 text-left font-medium">{CATEGORIES[id].label}</span>
                <span className="text-[11px] tabular-nums">{counts[id]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-auto space-y-0.5 pt-4">
          <button
            type="button"
            onClick={() => { onClose(); onHelp(); }}
            className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <CircleHelp className="h-[17px] w-[17px] shrink-0" />
            {t("nav.help")}
          </button>
          <button
            type="button"
            onClick={() => go("/settings")}
            className={cn(
              "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm font-medium transition-colors",
              current === "/settings"
                ? "bg-brand-soft text-brand-ink"
                : "text-ink-soft hover:bg-surface-2 hover:text-ink",
            )}
          >
            <Settings className="h-[17px] w-[17px] shrink-0" />
            {t("nav.settings")}
          </button>
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-line bg-surface p-2.5">
            <Avatar name={user?.name ?? "?"} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-ink">
                {user?.name ?? "…"}
              </span>
              <span className="block truncate text-[11px] text-ink-soft">
                {user?.email ?? ""}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-ink-soft" />
          </div>
        </div>
      </div>
    </div>
  );
}
