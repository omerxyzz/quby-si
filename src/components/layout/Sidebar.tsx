import {
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Mic,
  Plus,
  Settings,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { MAIN_NAV, type NavItem } from "../../data/nav";
import { CATEGORIES, type CategoryId } from "../../data/categories";
import { PrimaryButton } from "../ui/PrimaryButton";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import { useAuth } from "../../auth/AuthContext";
import { useI18n } from "../../i18n";
import { ShieldCheck } from "lucide-react";
import { AREA_IDS, activeAreaFromHash, useAreaCounts } from "../../lib/areas";

export function Sidebar({
  current,
  onNavigate,
  onNewTask,
  onHelp,
  onVoicePlan,
}: {
  current: string;
  onNavigate: (route: string) => void;
  onNewTask: () => void;
  onHelp: () => void;
  onVoicePlan: () => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const counts = useAreaCounts();
  const activeArea = activeAreaFromHash();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-line bg-sidebar px-4 pb-4 lg:flex">
      <div className="flex h-16 shrink-0 items-center px-2">
        <button type="button" onClick={() => onNavigate("/dashboard")}>
          <Logo />
        </button>
      </div>

      <PrimaryButton className="w-full" onClick={onNewTask}>
        <Plus className="h-4 w-4" />
        {t("nav.newTask")}
      </PrimaryButton>

      <nav className="mt-5 space-y-0.5">
        {MAIN_NAV.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            active={current === item.route}
            onClick={() => onNavigate(item.route)}
          />
        ))}
        {user?.role === "admin" && (
          <SidebarItem
            item={{ id: "admin", label: t("nav.admin"), icon: ShieldCheck, route: "/admin" }}
            active={current === "/admin"}
            onClick={() => onNavigate("/admin")}
          />
        )}

        {/* Ses ile Planla — her sayfadan erişilebilir eylem */}
        <button
          type="button"
          onClick={onVoicePlan}
          className="mt-1.5 flex h-9 w-full items-center gap-2.5 rounded-[10px] bg-brand-soft/70 px-3 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-soft"
        >
          <Mic className="h-[17px] w-[17px] shrink-0" />
          <span className="flex-1 text-left">{t("nav.voicePlan")}</span>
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
              title="Bu alandaki bekleyen görevler"
              onClick={() => onNavigate(active ? "/tasks" : `/tasks?alan=${id}`)}
              className={cn(
                "flex h-8 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm transition-colors",
                active
                  ? "bg-brand-soft/70 font-medium text-brand-ink"
                  : "text-ink-soft hover:bg-surface-2 hover:text-ink",
              )}
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", CATEGORIES[id].dot)} />
              <span className="flex-1 text-left font-medium">{CATEGORIES[id].label}</span>
              <span className="text-[11px] tabular-nums">{counts[id]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-auto space-y-0.5">
        <button
          type="button"
          onClick={onHelp}
          className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <CircleHelp className="h-[17px] w-[17px] shrink-0" />
          Yardım Merkezi
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/settings")}
          className={cn(
            "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm font-medium transition-colors",
            current === "/settings"
              ? "bg-brand-soft text-brand-ink"
              : "text-ink-soft hover:bg-surface-2 hover:text-ink",
          )}
        >
          <Settings className="h-[17px] w-[17px] shrink-0" />
          {t("nav.settings")}
        </button>

        <button
          type="button"
          className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-ink-soft/30"
        >
          <Avatar name={user?.name ?? "?"} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-ink">
              {user?.name ?? "…"}
            </span>
            <span className="block truncate text-[11px] text-ink-soft">
              {user?.email ?? ""}
            </span>
            {user && (
              <span className="mt-1 inline-block w-fit rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-ink">
                {user.planLabel}
              </span>
            )}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-soft" />
        </button>
      </div>
    </aside>
  );
}

function SidebarItem({
  item,
  active,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm transition-colors",
        active
          ? "bg-brand-soft font-medium text-brand-ink"
          : "font-medium text-ink-soft hover:bg-surface-2 hover:text-ink",
      )}
    >
      <Icon className="h-[17px] w-[17px] shrink-0" />
      <span className="flex-1 text-left">{item.labelKey ? t(item.labelKey) : item.label}</span>
      {active && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />}
    </button>
  );
}
