import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  ShieldCheck,
  Trash2,
  Users as UsersIcon,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { AnalyticsPanel } from "./admin/AnalyticsPanel";
import { useI18n } from "../i18n";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/ui/MetricCard";
import { DropdownVisual } from "../components/ui/DropdownVisual";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  hasGoogle: boolean;
  hasPassword: boolean;
  role: string;
  plan: "free" | "pro" | "max";
  planLabel: string;
  planExpires: number | null;
  createdAt: string;
  lastLoginAt: number | null;
  counts: { tasks: number; notes: number; events: number };
}

interface AdminOverview {
  users: number;
  verified: number;
  google: number;
  tasks: number;
  notes: number;
  events: number;
  uploads: number;
  logs7d: number;
  plans: Record<string, number>;
  signupsByDay: Record<string, number>;
}

interface SystemLog {
  id: number;
  ts: number;
  level: string;
  category: string;
  message: string;
  user_id: string | null;
  ip: string | null;
  meta: string | null;
}

const PLAN_TONE: Record<string, string> = {
  free: "bg-surface-2 text-ink-soft",
  pro: "bg-brand-soft text-brand-ink",
  max: "bg-yellow-soft text-yellow-ink",
};

function fmtDate(value: string | number | null): string {
  if (!value) return "—";
  const d = typeof value === "number" ? new Date(value) : new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
}

export function AdminPage() {
  const { t } = useI18n();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [search, setSearch] = useState("");
  const [logFilter, setLogFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [ov, us, lg] = await Promise.all([
        api.get<AdminOverview>("/admin/overview"),
        api.get<{ users: AdminUser[] }>("/admin/users"),
        api.get<{ logs: SystemLog[] }>("/admin/logs?limit=100"),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setLogs(lg.logs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yüklenemedi.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.trim().toLocaleLowerCase("tr");
    return users.filter(
      (u) =>
        u.email.toLocaleLowerCase("tr").includes(q) ||
        u.name.toLocaleLowerCase("tr").includes(q),
    );
  }, [users, search]);

  const filteredLogs = useMemo(
    () => (logFilter === "all" ? logs : logs.filter((l) => l.level === logFilter)),
    [logs, logFilter],
  );

  const changePlan = async (id: string, plan: string) => {
    await api.patch(`/admin/users/${id}/plan`, { plan });
    await load();
  };

  const deleteUser = async (user: AdminUser) => {
    if (!window.confirm(t("admin.deleteConfirm"))) return;
    await api.del(`/admin/users/${user.id}`);
    await load();
  };

  const maxSignups = Math.max(1, ...Object.values(overview?.signupsByDay ?? { a: 1 }));

  return (
    <div className="space-y-6">
      <AnalyticsPanel />

      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />

      {error && (
        <p className="rounded-xl bg-coral-soft px-4 py-3 text-[13px] text-coral-ink">{error}</p>
      )}

      {/* İstatistikler */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard compact icon={UsersIcon} tone="brand" label={t("admin.stats.users")} value={String(overview?.users ?? 0)} support={`${overview?.plans.pro ?? 0} Pro · ${overview?.plans.max ?? 0} Max`} />
        <MetricCard compact icon={BadgeCheck} tone="success" label={t("admin.stats.verified")} value={String(overview?.verified ?? 0)} support={`${overview?.google ?? 0} ${t("admin.stats.google")}`} />
        <MetricCard compact icon={ShieldCheck} tone="blue" label={t("admin.stats.logs")} value={String(overview?.logs7d ?? 0)} support={`${overview?.tasks ?? 0} ${t("admin.stats.tasks")} · ${overview?.notes ?? 0} ${t("admin.stats.notes")}`} />
        <MetricCard compact icon={Trash2} tone="yellow" label={t("admin.stats.uploads")} value={String(overview?.uploads ?? 0)} />
      </div>

      {/* Kayıt grafiği */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <h3 className="text-[13px] font-semibold text-ink">Son 14 gün kayıt</h3>
        <div className="mt-4 flex h-20 items-end gap-1.5">
          {Object.entries(overview?.signupsByDay ?? {}).map(([day, count]) => (
            <div key={day} className="group relative flex-1">
              <div
                className="w-full rounded-t-md bg-brand/70 transition-colors group-hover:bg-brand"
                style={{ height: `${Math.max(4, (count / maxSignups) * 72)}px` }}
                title={`${day}: ${count}`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Üyeler */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">
            {t("admin.members")}{" "}
            <span className="ml-1 text-[12px] font-normal text-ink-soft">({users.length})</span>
          </h2>
          <input
            aria-label={t("admin.membersSearch")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("admin.membersSearch")}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10 sm:w-72"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-semibold">{t("admin.col.email")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.plan")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.role")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.status")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.joined")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.lastLogin")}</th>
                <th className="px-3 py-3 font-semibold">{t("admin.col.usage")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="transition-colors hover:bg-surface-2/50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{user.name}</p>
                    <p className="text-[11.5px] text-ink-soft">{user.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", PLAN_TONE[user.plan])}>
                      {user.planLabel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">
                    {user.role === "admin" ? t("admin.role.admin") : t("admin.role.user")}
                  </td>
                  <td className="px-3 py-3">
                    {user.emailVerified ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-success-ink">
                        <BadgeCheck className="h-3.5 w-3.5" /> {t("admin.status.verified")}
                      </span>
                    ) : (
                      <span className="text-[12px] text-ink-soft">{t("admin.status.unverified")}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-ink-soft">{fmtDate(user.createdAt)}</td>
                  <td className="px-3 py-3 tabular-nums text-ink-soft">{fmtDate(user.lastLoginAt)}</td>
                  <td className="px-3 py-3 text-[12px] text-ink-soft">
                    {user.counts.tasks} ⋅ {user.counts.notes} ⋅ {user.counts.events}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <DropdownVisual
                        label=""
                        value={user.plan}
                        onChange={(value) => void changePlan(user.id, value)}
                        options={[
                          { value: "free", label: t("common.free") },
                          { value: "pro", label: t("common.pro") },
                          { value: "max", label: t("common.max") },
                        ]}
                      />
                      <button
                        type="button"
                        aria-label={t("common.delete")}
                        title={t("common.delete")}
                        onClick={() => void deleteUser(user)}
                        className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Günlükler */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">{t("admin.logs")}</h2>
          <DropdownVisual
            label=""
            value={logFilter}
            onChange={setLogFilter}
            options={[
              { value: "all", label: t("admin.logsAll") },
              { value: "info", label: t("admin.level.info") },
              { value: "warn", label: t("admin.level.warn") },
              { value: "alert", label: t("admin.level.alert") },
            ]}
          />
        </div>
        <ul className="divide-y divide-line/60">
          {filteredLogs.map((log) => (
            <li key={log.id} className="flex items-center gap-3 px-5 py-2.5 text-[12.5px]">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  log.level === "alert" ? "bg-coral" : log.level === "warn" ? "bg-accent-amber" : "bg-brand/60",
                )}
                title={log.level}
              />
              <span className="w-[130px] shrink-0 tabular-nums text-ink-soft">
                {new Date(log.ts).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="w-[70px] shrink-0 font-medium text-ink">{log.category}</span>
              <span className="min-w-0 flex-1 truncate text-ink" title={log.meta ?? undefined}>
                {log.message}
                {(() => {
                  try {
                    const meta = log.meta ? (JSON.parse(log.meta) as { hata?: string }) : null;
                    return meta?.hata ? (
                      <span className="ml-1.5 text-coral-ink">· {meta.hata.slice(0, 90)}</span>
                    ) : null;
                  } catch {
                    return null;
                  }
                })()}
              </span>
              <span className="hidden shrink-0 tabular-nums text-ink-soft sm:block">{log.ip ?? ""}</span>
            </li>
          ))}
          {filteredLogs.length === 0 && (
            <li className="px-5 py-8 text-center text-[13px] text-ink-soft">—</li>
          )}
        </ul>
      </section>
    </div>
  );
}
