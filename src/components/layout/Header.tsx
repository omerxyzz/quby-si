import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, ChevronDown, Inbox, ListTodo, LogOut, Menu, Search, Settings, Sparkles, User } from "lucide-react";
import { SearchInput } from "../ui/SearchInput";
import { IconButton } from "../ui/IconButton";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import { useAuth } from "../../auth/AuthContext";
import { LanguageSwitcher } from "../../i18n/LanguageSwitcher";
import { cn } from "../../lib/utils";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n";

interface Notifications {
  overdue: { count: number; items: { title: string; dueDate: string }[] };
  todayEvents: { title: string; start: string }[];
  inboxPending: number;
  credits: number;
}

export function Header({
  title,
  onOpenMenu,
}: {
  title: string;
  onOpenMenu: () => void;
}) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notifications | null>(null);

  const loadNotifs = useCallback(() => {
    api
      .get<Notifications>("/notifications")
      .then(setNotifs)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) return;
    loadNotifs();
    const timer = window.setInterval(loadNotifs, 60_000);
    return () => window.clearInterval(timer);
  }, [user, loadNotifs]);

  useEffect(() => {
    if (!menuOpen && !bellOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
      if (!bellRef.current?.contains(event.target as Node)) setBellOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen, bellOpen]);

  const firstName = user?.name.split(" ")[0] ?? "";
  const unread =
    (notifs && (notifs.overdue.count > 0 || notifs.todayEvents.length > 0 || notifs.inboxPending > 0)) ?? false;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md md:px-8">
      <IconButton
        aria-label="Menüyü aç"
        className="lg:hidden"
        onClick={onOpenMenu}
      >
        <Menu className="h-[18px] w-[18px]" />
      </IconButton>
      <button
        type="button"
        className="flex items-center lg:hidden"
        aria-label="Quby.si"
      >
        <Logo className="text-[18px]" />
      </button>

      <h1 className="hidden text-[15px] font-semibold tracking-tight text-ink sm:block">
        {title}
      </h1>

      <div className="ml-auto flex items-center gap-2.5">
        <SearchInput shortcut="⌘K" className="hidden w-64 md:block" placeholder={t("header.searchPlaceholder")} />
        <IconButton aria-label="Ara" className="md:hidden">
          <Search className="h-[18px] w-[18px]" />
        </IconButton>
        <LanguageSwitcher />
        <div className="relative" ref={bellRef}>
          <IconButton
            aria-label="Bildirimler"
            dot={unread}
            onClick={() => {
              setBellOpen((o) => !o);
              loadNotifs();
            }}
          >
            <Bell className="h-[18px] w-[18px]" />
          </IconButton>
          {bellOpen && (
            <div className="qd-fade-in absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
              <p className="border-b border-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                {t("header.notifs")}
              </p>
              <div className="max-h-80 overflow-y-auto p-1.5">
                {!notifs ? (
                  <p className="px-3 py-6 text-center text-[13px] text-ink-soft">{t("header.notifsLoading")}</p>
                ) : notifs.overdue.count === 0 && notifs.todayEvents.length === 0 && notifs.inboxPending === 0 ? (
                  <p className="px-3 py-6 text-center text-[13px] text-ink-soft">{t("header.notifsEmpty")}</p>
                ) : (
                  <>
                    {notifs.overdue.count > 0 && (
                      <a
                        href="#/tasks"
                        onClick={() => setBellOpen(false)}
                        className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2"
                      >
                        <span className="flex items-center gap-2 text-[13px] font-medium text-coral-ink">
                          <ListTodo className="h-4 w-4 shrink-0" />
                          {t("header.notifsOverdue", { n: notifs.overdue.count })}
                        </span>
                        {notifs.overdue.items.slice(0, 3).map((item) => (
                          <span key={item.title} className="mt-1 block truncate pl-6 text-[12px] text-ink-soft">
                            • {item.title} <span className="text-ink-soft/70">({item.dueDate})</span>
                          </span>
                        ))}
                      </a>
                    )}
                    {notifs.todayEvents.length > 0 && (
                      <a
                        href="#/calendar"
                        onClick={() => setBellOpen(false)}
                        className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2"
                      >
                        <span className="flex items-center gap-2 text-[13px] font-medium text-brand-ink">
                          <CalendarDays className="h-4 w-4 shrink-0" />
                          {t("header.notifsToday")}
                        </span>
                        {notifs.todayEvents.map((ev) => (
                          <span key={ev.title} className="mt-1 block truncate pl-6 text-[12px] text-ink-soft">
                            • {ev.start} {ev.title}
                          </span>
                        ))}
                      </a>
                    )}
                    {notifs.inboxPending > 0 && (
                      <a
                        href="#/inbox"
                        onClick={() => setBellOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
                      >
                        <Inbox className="h-4 w-4 shrink-0 text-blue-ink" />
                        {t("header.notifsInbox", { n: notifs.inboxPending })}
                      </a>
                    )}
                    {notifs.credits < 10 && (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[12.5px] text-yellow-ink">
                        <Sparkles className="h-4 w-4 shrink-0" />
                        {t("header.notifsCredits", { n: notifs.credits })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="hidden h-5 w-px bg-line sm:block" />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Profil menüsü"
            className="flex items-center gap-1.5 rounded-full p-0.5 transition-colors hover:bg-surface-2"
          >
            <Avatar name={user?.name ?? "Q"} />
            <ChevronDown
              className={cn(
                "hidden h-3.5 w-3.5 text-ink-soft transition-transform sm:block",
                menuOpen && "rotate-180",
              )}
            />
          </button>

          {menuOpen && (
            <div className="qd-fade-in absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {user?.name}
                </p>
                <p className="truncate text-[11.5px] text-ink-soft">{user?.email}</p>
              </div>
              <div className="p-1.5">
                <a
                  href="#/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <User className="h-4 w-4" />
                  {t("header.profile")}
                </a>
                <a
                  href="#/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <Settings className="h-4 w-4" />
                  {t("nav.settings")}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void logout();
                  }}
                  className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-coral-ink transition-colors hover:bg-coral-soft"
                >
                  <LogOut className="h-4 w-4" />
                  {t("common.logout")}
                </button>
              </div>
              {firstName && (
                <p className="border-t border-line bg-surface-2/50 px-4 py-2 text-center text-[11px] text-ink-soft">
                  {t("header.greeting", { name: firstName })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
