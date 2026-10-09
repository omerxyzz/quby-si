import { useCallback, useEffect, useState } from "react";
import { MetricCard } from "../../components/ui/MetricCard";
import { Activity, BarChart3, Clock, Eye, Gauge, Users } from "lucide-react";
import { Segmented } from "../../components/ui/Segmented";

interface Daily {
  day: string;
  visitors: number;
  sessions: number;
  pageviews: number;
}
interface AnalyticsData {
  days: number;
  totals: {
    visitors: number;
    sessions: number;
    pageviews: number;
    avgDurationSec: number;
    registeredSessions: number;
    live: number;
  };
  daily: Daily[];
  pages: { path: string; views: number; avg_ms: number | null }[];
  referrers: { referrer: string; c: number }[];
  langs: { lang: string; c: number }[];
  devices: { device: string; c: number }[];
  browsers: { browser: string; c: number }[];
  utm: { source: string; medium: string; c: number }[];
  funnel: Record<string, number>;
  recent: {
    sid: string;
    start: number;
    pages: number;
    duration_ms: number;
    device: string;
    lang: string;
    referrer: string;
    registered: number;
  }[];
}

const DEVICE_LABEL: Record<string, string> = { mobile: "Mobil", desktop: "Masaüstü", tablet: "Tablet", "-": "Bilinmeyen" };
const BROWSER_LABEL: Record<string, string> = { chrome: "Chrome", safari: "Safari", firefox: "Firefox", edge: "Edge", opera: "Opera", other: "Diğer", "-": "-" };
const FUNNEL_LABELS: [string, string][] = [
  ["pricing_view", "Fiyatlandırmayı gördü"],
  ["register_start", "Kayıt formu açtı"],
  ["register_success", "Kayıt oldu"],
  ["login_success", "Giriş yaptı"],
  ["voice_open", "Sesli planı açtı"],
  ["chat_open", "AI sohbeti açtı"],
  ["cards_generate", "Kart üretti"],
];

function fmtDuration(sec: number): string {
  if (!sec) return "0sn";
  if (sec < 60) return `${sec}sn`;
  return `${Math.floor(sec / 60)}dk ${sec % 60}sn`;
}

/** Basit SVG çizgi grafiği: ziyaretçi + sayfa görüntüleme. */
function TrendChart({ daily }: { daily: Daily[] }) {
  if (daily.length < 2) {
    return <p className="py-8 text-center text-[13px] text-ink-soft">Grafik için en az 2 günlük veri gerekir.</p>;
  }
  const W = 720, H = 200, P = 28;
  const max = Math.max(...daily.map((d) => Math.max(d.visitors, d.pageviews)), 4);
  const stepX = (W - P * 2) / (daily.length - 1);
  const yOf = (v: number) => H - P - (v / max) * (H - P * 2);
  const line = (key: "visitors" | "pageviews") =>
    daily.map((d, i) => `${i === 0 ? "M" : "L"} ${P + i * stepX} ${yOf(d[key])}`).join(" ");
  const area = (key: "visitors" | "pageviews") =>
    `${line(key)} L ${P + (daily.length - 1) * stepX} ${H - P} L ${P} ${H - P} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      {[0, 0.5, 1].map((f) => (
        <line key={f} x1={P} x2={W - P} y1={yOf(max * f)} y2={yOf(max * f)} stroke="var(--color-line, #e5e8f0)" strokeWidth="1" />
      ))}
      <path d={area("pageviews")} fill="rgba(117,103,248,0.08)" />
      <path d={line("pageviews")} fill="none" stroke="#4E86F0" strokeWidth="2" />
      <path d={line("visitors")} fill="none" stroke="#7567F8" strokeWidth="2.5" />
      {daily.map((d, i) =>
        i === daily.length - 1 ? (
          <circle key={d.day} cx={P + i * stepX} cy={yOf(d.visitors)} r="4" fill="#7567F8" />
        ) : null,
      )}
      <text x={P} y={16} fontSize="11" fill="#7b8194">Ziyaretçi (mor) · Görüntüleme (mavi) — en fazla {max}</text>
    </svg>
  );
}

export function AnalyticsPanel() {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/analytics?days=${days}`, {
        headers: { "X-Requested-With": "fetch" },
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("Yüklenemedi");
      setData((await res.json()) as AnalyticsData);
      setError(null);
    } catch {
      setError("Analitik yüklenemedi.");
    }
  }, [days]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(load, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <section className="rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">
          Analitik {data ? <span className="ml-1 text-[12px] font-normal text-ink-soft">({data.days} gün)</span> : null}
        </h2>
        <div className="flex items-center gap-3">
          {data && data.totals.live > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11.5px] font-medium text-success-ink">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-success" />
              </span>
              Şu an: {data.totals.live}
            </span>
          )}
          <Segmented
            value={days}
            onChange={(v: string) => setDays(v as "7" | "30" | "90")}
            options={[
              { value: "7", label: "7 gün" },
              { value: "30", label: "30 gün" },
              { value: "90", label: "90 gün" },
            ]}
          />
        </div>
      </div>

      {error && <p className="px-5 py-4 text-[13px] text-coral-ink">{error}</p>}
      {!data && !error && <p className="px-5 py-10 text-center text-[13px] text-ink-soft">Yükleniyor…</p>}

      {data && (
        <div className="space-y-6 p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            <MetricCard compact icon={Users} tone="brand" label="Ziyaretçi" value={String(data.totals.visitors)} />
            <MetricCard compact icon={Activity} tone="blue" label="Oturum" value={String(data.totals.sessions)} />
            <MetricCard compact icon={Eye} tone="coral" label="Sayfa görüntüleme" value={String(data.totals.pageviews)} />
            <MetricCard compact icon={Clock} tone="yellow" label="Ort. süre" value={fmtDuration(data.totals.avgDurationSec)} />
            <MetricCard compact icon={Gauge} tone="success" label="Kayıtlı oturum" value={String(data.totals.registeredSessions)} />
            <MetricCard compact icon={BarChart3} tone="brand" label="Şu an aktif" value={String(data.totals.live)} />
          </div>

          <div className="rounded-xl border border-line p-4">
            <TrendChart daily={data.daily} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">En çok görüntülenen sayfalar</h3>
              <ul className="divide-y divide-line/60 text-[12.5px]">
                {data.pages.length === 0 && <li className="py-3 text-ink-soft">Veri yok</li>}
                {data.pages.map((p) => (
                  <li key={p.path} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-ink">{p.path}</span>
                    <span className="shrink-0 tabular-nums font-medium text-ink">{p.views} görüntüleme</span>
                    <span className="w-16 shrink-0 text-right tabular-nums text-ink-soft">{p.avg_ms ? fmtDuration(Math.round(p.avg_ms / 1000)) : "—"}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">Trafik kaynakları</h3>
              <ul className="divide-y divide-line/60 text-[12.5px]">
                {data.referrers.length === 0 && <li className="py-3 text-ink-soft">Veri yok</li>}
                {data.referrers.map((r) => (
                  <li key={r.referrer} className="flex items-center justify-between py-2">
                    <span className="min-w-0 flex-1 truncate text-ink">{r.referrer}</span>
                    <span className="shrink-0 tabular-nums font-medium text-ink">{r.c} oturum</span>
                  </li>
                ))}
              </ul>
              {data.utm.length > 0 && (
                <>
                  <h3 className="mb-2 mt-4 text-[13px] font-semibold text-ink">Kampanyalar (UTM)</h3>
                  <ul className="divide-y divide-line/60 text-[12.5px]">
                    {data.utm.map((u) => (
                      <li key={`${u.source}/${u.medium}`} className="flex items-center justify-between py-2">
                        <span className="min-w-0 flex-1 truncate text-ink">{u.source} / {u.medium}</span>
                        <span className="shrink-0 tabular-nums font-medium text-ink">{u.c}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">Cihaz</h3>
              <ul className="text-[12.5px]">
                {data.devices.map((d) => (
                  <li key={d.device} className="flex justify-between py-1.5">
                    <span className="text-ink">{DEVICE_LABEL[d.device] ?? d.device}</span>
                    <span className="tabular-nums text-ink-soft">{d.c}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">Dil</h3>
              <ul className="text-[12.5px]">
                {data.langs.map((l) => (
                  <li key={l.lang} className="flex justify-between py-1.5">
                    <span className="uppercase text-ink">{l.lang}</span>
                    <span className="tabular-nums text-ink-soft">{l.c}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">Tarayıcı</h3>
              <ul className="text-[12.5px]">
                {data.browsers.map((b) => (
                  <li key={b.browser} className="flex justify-between py-1.5">
                    <span className="text-ink">{BROWSER_LABEL[b.browser] ?? b.browser}</span>
                    <span className="tabular-nums text-ink-soft">{b.c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-[13px] font-semibold text-ink">Dönüşüm hunisi</h3>
            <div className="space-y-1.5">
              {FUNNEL_LABELS.map(([key, label]) => {
                const max = Math.max(...FUNNEL_LABELS.map(([k]) => data.funnel[k] ?? 0), 1);
                const v = data.funnel[key] ?? 0;
                return (
                  <div key={key} className="flex items-center gap-3 text-[12.5px]">
                    <span className="w-40 shrink-0 text-ink-soft">{label}</span>
                    <div className="h-5 flex-1 overflow-hidden rounded-lg bg-surface-2">
                      <div className="h-full rounded-lg bg-gradient-to-r from-brand to-accent-blue" style={{ width: `${(v / max) * 100}%` }} />
                    </div>
                    <span className="w-10 shrink-0 text-right tabular-nums font-medium text-ink">{v}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-[13px] font-semibold text-ink">Son oturumlar</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
                    <th className="py-2 pr-3 font-medium">Zaman</th>
                    <th className="py-2 pr-3 font-medium">Sayfa</th>
                    <th className="py-2 pr-3 font-medium">Süre</th>
                    <th className="py-2 pr-3 font-medium">Cihaz</th>
                    <th className="py-2 pr-3 font-medium">Dil</th>
                    <th className="py-2 pr-3 font-medium">Kaynak</th>
                    <th className="py-2 font-medium">Üye</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {data.recent.map((s) => (
                    <tr key={s.sid}>
                      <td className="py-2 pr-3 tabular-nums text-ink-soft">
                        {new Date(s.start).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-ink">{s.pages}</td>
                      <td className="py-2 pr-3 tabular-nums text-ink">{fmtDuration(Math.round(s.duration_ms / 1000))}</td>
                      <td className="py-2 pr-3 text-ink">{DEVICE_LABEL[s.device] ?? s.device}</td>
                      <td className="py-2 pr-3 uppercase text-ink">{s.lang}</td>
                      <td className="py-2 pr-3 max-w-[140px] truncate text-ink-soft">{s.referrer}</td>
                      <td className="py-2">{s.registered ? "✓" : "—"}</td>
                    </tr>
                  ))}
                  {data.recent.length === 0 && (
                    <tr><td colSpan={7} className="py-4 text-center text-ink-soft">Henüz oturum verisi yok</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
