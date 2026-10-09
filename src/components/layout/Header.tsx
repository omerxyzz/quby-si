import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, User } from "lucide-react";
import { SearchInput } from "../ui/SearchInput";
import { IconButton } from "../ui/IconButton";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import { useAuth } from "../../auth/AuthContext";
import { LanguageSwitcher } from "../../i18n/LanguageSwitcher";
import { cn } from "../../lib/utils";

export function Header({
  title,
  onOpenMenu,
}: {
  title: string;
  onOpenMenu: () => void;
}) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const firstName = user?.name.split(" ")[0] ?? "";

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
        <SearchInput shortcut="⌘K" className="hidden w-64 md:block" />
        <IconButton aria-label="Ara" className="md:hidden">
          <Search className="h-[18px] w-[18px]" />
        </IconButton>
        <LanguageSwitcher />
        <IconButton aria-label="Bildirimler" dot className="hidden sm:grid">
          <Bell className="h-[18px] w-[18px]" />
        </IconButton>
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
                  Profilim
                </a>
                <a
                  href="#/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <Settings className="h-4 w-4" />
                  Ayarlar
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
                  Çıkış yap
                </button>
              </div>
              {firstName && (
                <p className="border-t border-line bg-surface-2/50 px-4 py-2 text-center text-[11px] text-ink-soft">
                  İyi günler, {firstName} ☀️
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
