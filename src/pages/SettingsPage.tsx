import { useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  Eye,
  Lock,
  Monitor,
  Moon,
  Palette,
  Sun,
  User,
} from "lucide-react";
import { cn } from "../lib/utils";
import { useI18n } from "../i18n";
import { api, ApiError } from "../lib/api";
import type { UserPrefs } from "../lib/types";
import { useAuth } from "../auth/AuthContext";
import { PageHeader } from "../components/ui/PageHeader";
import {
  FieldRow,
  SettingsSection,
  ToggleRow,
} from "../components/settings/SettingsSection";
import { DropdownVisual } from "../components/ui/DropdownVisual";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { PrimaryButton } from "../components/ui/PrimaryButton";

type ThemeChoice = "acik" | "koyu" | "sistem";

const SECTIONS = [
  { id: "profil", key: "settings.sec.profile", icon: User },
  { id: "gorunum", key: "settings.sec.appearance", icon: Palette },
  { id: "takvim", key: "settings.sec.calendar", icon: CalendarDays },
  { id: "hatirlaticilar", key: "settings.sec.reminders", icon: Bell },
  { id: "gizlilik", key: "settings.sec.privacy", icon: Lock },
  { id: "hesap", key: "settings.sec.account", icon: Eye },
] as const;

const field =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10 sm:max-w-sm";

export function SettingsPage() {
  const { t } = useI18n();  const { user, updateUser, logout } = useAuth();
  const [activeSection, setActiveSection] = useState<string>("profil");
  const [name, setName] = useState(user?.name ?? "");
  const [prefs, setPrefs] = useState<UserPrefs>(user?.prefs ?? {});
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [theme, setTheme] = useState<ThemeChoice>(user?.prefs.theme ?? "acik");

  useEffect(() => {
    setName(user?.name ?? "");
    setPrefs(user?.prefs ?? {});
    setTheme(user?.prefs.theme ?? "acik");
  }, [user]);

  // Tema önizlemesi — yerel olarak uygulanır, kaydedilince sunucuya yazılır.
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "koyu") root.dataset.theme = "dark";
    else if (theme === "sistem") {
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (dark) root.dataset.theme = "dark";
      else delete root.dataset.theme;
    } else {
      delete root.dataset.theme;
    }
  }, [theme]);

  const saveProfile = async () => {
    if (name.trim().length < 2) {
      setProfileMsg(t("settings.nameShort"));
      return;
    }
    try {
      await api.put("/settings/profile", { name: name.trim() });
      updateUser({ name: name.trim() });
      setProfileMsg("Kaydedildi ✓");
      setTimeout(() => setProfileMsg(null), 1600);
    } catch (err) {
      setProfileMsg(err instanceof ApiError ? err.message : t("settings.saveFailed"));
    }
  };

  const savePrefs = async (next: UserPrefs) => {
    setPrefs((current) => ({ ...current, ...next }));
    try {
      await api.put("/settings/prefs", next);
      updateUser({ prefs: { ...prefs, ...next } });
    } catch {
      // sessizce yut: görünüm yine de önizlenir
    }
  };

  const changePassword = async () => {
    setPwMsg(null);
    if (pwNext.length < 8 || !/\d/.test(pwNext)) {
      setPwMsg({ ok: false, text: t("settings.pwShort") });
      return;
    }
    try {
      await api.post("/auth/password", { current: pwCurrent, next: pwNext });
      setPwMsg({ ok: true, text: t("settings.pwDone") });
      setPwCurrent("");
      setPwNext("");
      setTimeout(() => void logout(), 1800);
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof ApiError ? err.message : t("settings.pwFailed") });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("page.settings.title")} subtitle={t("page.settings.subtitle")} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="h-fit rounded-2xl border border-line bg-surface p-2 shadow-card lg:sticky lg:top-20">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;
              return (
                <li key={section.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 whitespace-nowrap rounded-[10px] px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-soft text-brand-ink"
                        : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    {t(section.key)}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          {activeSection === "profil" && (
          <SettingsSection
            icon={User}
            title="Profilim"
            description={t("settings.profileHint")}
          >
            <FieldRow label={t("settings.name")}>
              <div className="flex gap-2 sm:max-w-sm">
                <input
                  aria-label="Görünen ad"
                  className={field}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                />
                <SecondaryButton size="sm" onClick={() => void saveProfile()}>
                  {t("common.save")}
                </SecondaryButton>
              </div>
            </FieldRow>
            {profileMsg && (
              <p className="text-[12.5px] text-brand-ink sm:pl-[212px]">{profileMsg}</p>
            )}
            <FieldRow label="E-posta" hint={user?.emailVerified ? t("settings.verified") : t("settings.unverified")}>
              <span className="text-sm font-medium text-ink">{user?.email}</span>
            </FieldRow>
          </SettingsSection>
          )}

          {activeSection === "gorunum" && (
          <SettingsSection
            icon={Palette}
            title="Görünüm"
            description={t("settings.appearanceHint")}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ThemeCard
                icon={Sun}
                label={t("settings.themeLight")}
                active={theme === "acik"}
                onClick={() => {
                  setTheme("acik");
                  void savePrefs({ theme: "acik" });
                }}
                preview="light"
              />
              <ThemeCard
                icon={Moon}
                label={t("settings.themeDark")}
                active={theme === "koyu"}
                onClick={() => {
                  setTheme("koyu");
                  void savePrefs({ theme: "koyu" });
                }}
                preview="dark"
              />
              <ThemeCard
                icon={Monitor}
                label={t("settings.themeSystem")}
                active={theme === "sistem"}
                onClick={() => {
                  setTheme("sistem");
                  void savePrefs({ theme: "sistem" });
                }}
                preview="system"
              />
            </div>
          </SettingsSection>
          )}

          {activeSection === "takvim" && (
          <SettingsSection
            icon={CalendarDays}
            title="Takvim tercihleri"
            description={t("settings.calendarHint")}
          >
            <FieldRow label={t("settings.weekStart")}>
              <DropdownVisual
                className="sm:max-w-sm"
                menuClassName="left-0 sm:left-auto sm:right-0"
                label=""
                value={prefs.firstDay ?? "pzt"}
                onChange={(value) => void savePrefs({ firstDay: value as "pzt" | "paz" })}
                options={[
                  { value: "pzt", label: t("settings.monday") },
                  { value: "paz", label: t("settings.sunday") },
                ]}
              />
            </FieldRow>
            <ToggleRow
              title="24 saat biçimi"
              description={t("settings.hours24")}
              on={prefs.time24 ?? true}
            />
            <ToggleRow
              title={t("settings.weekend")}
              description={t("settings.weekendHint")}
              on={prefs.weekendHighlight ?? false}
            />
            <FieldRow label={t("settings.dailyGoal")} hint={t("settings.dailyGoalHint")}>
              <DropdownVisual
                className="sm:max-w-sm"
                menuClassName="left-0 sm:left-auto sm:right-0"
                label=""
                value={String(user?.dailyGoal ?? 5)}
                onChange={(value) => void savePrefs({ dailyGoal: Number(value) })}
                options={[3, 5, 8].map((n) => ({ value: String(n), label: `${n} iş` }))}
              />
            </FieldRow>
          </SettingsSection>
          )}

          {activeSection === "hatirlaticilar" && (
          <SettingsSection
            icon={Bell}
            title="Hatırlatıcılar"
            description={t("settings.remindersHint")}
          >
            <ToggleRow
              title={t("settings.taskRem")}
              description={t("settings.taskRemHint")}
              on={true}
            />
            <ToggleRow
              title={t("settings.emailNotif")}
              description={t("settings.emailNotifHint")}
              on={false}
            />
            <ToggleRow
              title={t("settings.sound")}
              description={t("settings.soundHint")}
              on={false}
            />
          </SettingsSection>
          )}

          {activeSection === "gizlilik" && (
          <SettingsSection icon={Lock} title="Gizlilik" description={t("settings.privacyHint")}>
            <div className="rounded-xl bg-surface-2 p-4 text-[13px] leading-relaxed text-ink-soft">
              Görev, not ve fotoğrafların yalnızca hesabınla ilişkili olarak saklanır.
              Başka hiçbir hesap bu verilere erişemez.
            </div>
          </SettingsSection>
          )}

          {activeSection === "hesap" && (
          <SettingsSection icon={Eye} title="Hesap" description={t("settings.accountHint")}>
            {user?.hasPassword && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-ink">{t("settings.pwChange")}</p>
                <div className="grid gap-2 sm:max-w-sm">
                  <input
                    type="password"
                    aria-label="Mevcut şifre"
                    placeholder={t("settings.pwCurrent")}
                    autoComplete="current-password"
                    className={field}
                    value={pwCurrent}
                    onChange={(e) => setPwCurrent(e.target.value)}
                  />
                  <input
                    type="password"
                    aria-label="Yeni şifre"
                    placeholder={t("settings.pwNewHint")}
                    autoComplete="new-password"
                    className={field}
                    value={pwNext}
                    onChange={(e) => setPwNext(e.target.value)}
                  />
                  {pwMsg && (
                    <p className={cn("text-[12.5px]", pwMsg.ok ? "text-success-ink" : "text-coral-ink")}>
                      {pwMsg.text}
                    </p>
                  )}
                  <div>
                    <PrimaryButton size="sm" onClick={() => void changePassword()}>
                      Şifreyi güncelle
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 p-4">
              <div>
                <p className="text-sm font-medium text-ink">Tüm oturumları kapat</p>
                <p className="text-[11.5px] text-ink-soft">
                  Her cihazdan çıkış yapılır (şifre değişimi sonrası önerilir).
                </p>
              </div>
              <SecondaryButton
                size="sm"
                onClick={async () => {
                  await api.post("/auth/logout-all");
                  await logout();
                }}
              >
                Oturumları kapat
              </SecondaryButton>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void logout()}
                className="text-[13px] font-medium text-coral-ink transition-colors hover:text-coral"
              >
                Çıkış yap
              </button>
            </div>
          </SettingsSection>
          )}
        </div>
      </div>
    </div>
  );
}

function ThemeCard({
  icon: Icon,
  label,
  active,
  onClick,
  preview,
}: {
  icon: typeof Sun;
  label: string;
  active: boolean;
  onClick: () => void;
  preview: "light" | "dark" | "system";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative rounded-2xl border p-3 text-left transition-all",
        active
          ? "border-brand/60 bg-brand-soft/30 shadow-card"
          : "border-line bg-surface hover:border-ink-soft/30",
      )}
    >
      {active && (
        <span className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
      )}
      <ThemePreview variant={preview} />
      <p className="mt-3 flex items-center gap-2 text-[13px] font-medium text-ink">
        <Icon className="h-4 w-4 text-ink-soft" />
        {label}
      </p>
    </button>
  );
}

function ThemePreview({ variant }: { variant: "light" | "dark" | "system" }) {
  const base = "h-20 overflow-hidden rounded-xl border border-line";
  return (
    <div
      className={cn(
        base,
        variant === "light" && "bg-[#f8f9fc]",
        variant === "dark" && "border-[#2b3040] bg-[#111318]",
        variant === "system" && "bg-gradient-to-r from-[#f8f9fc] from-50% to-[#111318] to-50%",
      )}
    >
      <div className="flex h-full">
        <div
          className={cn(
            "h-full w-1/3 border-r",
            variant === "light" && "border-[#e9ebf2] bg-white",
            variant === "dark" && "border-[#2b3040] bg-[#171922]",
            variant === "system" && "border-[#e9ebf2] bg-white",
          )}
        />
        <div className="flex-1 space-y-1.5 p-2">
          <div
            className={cn(
              "h-2 w-3/4 rounded-full",
              variant === "dark" ? "bg-[#2b3040]" : "bg-[#e9ebf2]",
            )}
          />
          <div
            className={cn(
              "h-2 w-1/2 rounded-full",
              variant === "dark" ? "bg-[#2b3040]" : "bg-[#e9ebf2]",
            )}
          />
          <div className="h-3.5 w-16 rounded-md bg-gradient-to-r from-[#7567f8] to-[#4e86f0]" />
        </div>
      </div>
    </div>
  );
}
