import { useEffect } from "react";
import {
  CalendarDays,
  Camera,
  Check,
  GraduationCap,
  ListTodo,
  Mic,
  NotebookPen,
  Repeat,
  Sparkles,
  Timer,
} from "lucide-react";
import { cn } from "../lib/utils";
import { useI18n } from "../i18n";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { Logo } from "../components/ui/Logo";
import { track } from "../lib/analytics";

const FEATURES = [
  { icon: CalendarDays, titleKey: "landing.f1.title", textKey: "landing.f1.text", tone: "bg-brand-soft text-brand-ink" },
  { icon: ListTodo, titleKey: "landing.f2.title", textKey: "landing.f2.text", tone: "bg-blue-soft text-blue-ink" },
  { icon: Sparkles, titleKey: "landing.f3.title", textKey: "landing.f3.text", tone: "bg-yellow-soft text-yellow-ink" },
  { icon: NotebookPen, titleKey: "landing.f4.title", textKey: "landing.f4.text", tone: "bg-success-soft text-success-ink" },
  { icon: Timer, titleKey: "landing.f5.title", textKey: "landing.f5.text", tone: "bg-coral-soft text-coral-ink" },
  { icon: Repeat, titleKey: "landing.f6.title", textKey: "landing.f6.text", tone: "bg-brand-soft text-brand-ink" },
  { icon: Mic, titleKey: "landing.f9.title", textKey: "landing.f9.text", tone: "bg-coral-soft text-coral-ink" },
  { icon: Sparkles, titleKey: "landing.f7.title", textKey: "landing.f7.text", tone: "bg-yellow-soft text-yellow-ink" },
  { icon: Camera, titleKey: "landing.f8.title", textKey: "landing.f8.text", tone: "bg-blue-soft text-blue-ink" },
] as const;

interface PlanDef {
  id: "free" | "pro" | "max";
  price: string;
  descKey: string;
  highlight?: boolean;
  items: { key?: string; n?: number; unlimited?: boolean; strong?: boolean }[];
}

const PLANS: PlanDef[] = [
  {
    id: "free",
    price: "$0",
    descKey: "landing.planFree.desc",
    items: [
      { key: "landing.limits.credits", n: 20, strong: true },
      { key: "landing.limits.voiceDaily", n: 3, strong: true },
      { key: "landing.limits.tasks", n: 100 },
      { key: "landing.limits.notes", n: 20 },
      { key: "landing.limits.subjects", n: 3 },
      { key: "landing.limits.habits", n: 5 },
      { key: "landing.limits.uploads", n: 10 },
    ],
  },
  {
    id: "pro",
    price: "$5",
    descKey: "landing.planPro.desc",
    highlight: true,
    items: [
      { key: "landing.limits.credits", n: 120, strong: true },
      { key: "landing.limits.voiceDaily", n: 6, strong: true },
      { key: "landing.limits.tasks", n: 50000, strong: true },
      { key: "landing.limits.notes", n: 5000, strong: true },
      { key: "landing.limits.photoNote" },
      { key: "landing.limits.subjects", n: 20 },
      { key: "landing.limits.habits", n: 25 },
      { key: "landing.limits.uploads", n: 500 },
      { key: "landing.limits.priority" },
    ],
  },
  {
    id: "max",
    price: "$25",
    descKey: "landing.planMax.desc",
    items: [
      { key: "landing.limits.credits", n: 300, strong: true },
      { key: "landing.limits.voiceDaily", n: 16, strong: true },
      { key: "landing.limits.maxAll", strong: true },
      { key: "landing.limits.photoNote" },
      { key: "landing.limits.earlyAccess" },
      { key: "landing.limits.priority" },
    ],
  },
];

export function LandingPage() {
  const { t } = useI18n();

  // Fiyatlandırma bölümü ilk kez göründüğünde bir kez say.
  useEffect(() => {
    const el = document.querySelector("#pricing");
    if (!el) return;
    let seen = false;
    const obs = new IntersectionObserver((entries) => {
      if (!seen && entries.some((e) => e.isIntersecting)) {
        seen = true;
        track("pricing_view");
        obs.disconnect();
      }
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Üst çubuk */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <a
              href="#/login"
              className="hidden h-9 items-center rounded-xl px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2 sm:inline-flex"
            >
              {t("common.login")}
            </a>
            <a
              href="#/register"
              className="inline-flex h-9 items-center rounded-xl bg-brand px-4 text-[13px] font-medium text-white shadow-card transition-colors hover:bg-brand-strong"
            >
              {t("common.register")}
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-brand-soft/60 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-blue-soft/50 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 py-20 text-center sm:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-[12px] font-medium text-ink-soft shadow-card">
            <Sparkles className="h-3.5 w-3.5 text-brand" />
            {t("landing.badge")}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-ink sm:text-6xl">
            {t("landing.heroTitle1")}{" "}
            <span className="bg-gradient-to-r from-brand to-accent-blue bg-clip-text text-transparent">
              {t("landing.heroTitle2")}
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">
            {t("landing.heroText")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#/register"
              className="inline-flex h-12 items-center rounded-2xl bg-brand px-7 text-[15px] font-semibold text-white shadow-soft transition-all hover:bg-brand-strong"
            onClick={() => track("cta_click", "hero")}
            >
              {t("landing.ctaStart")}
            </a>
            <a
              href="#/login"
              className="inline-flex h-12 items-center rounded-2xl border border-line bg-surface px-7 text-[15px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              {t("landing.ctaLogin")}
            </a>
          </div>
          <p className="mt-4 text-[12px] text-ink-soft">{t("landing.noCard")}</p>
        </div>
      </section>

      {/* Özellikler */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("landing.featuresTitle")}
        </h2>
        <p className="mt-2 text-center text-[15px] text-ink-soft">{t("landing.featuresSubtitle")}</p>
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.titleKey}
                className="rounded-2xl border border-line bg-surface p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-soft"
              >
                <span className={cn("grid h-10 w-10 place-items-center rounded-xl", feature.tone)}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-ink">{t(feature.titleKey)}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
                  {t(feature.textKey)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Fiyatlandırma */}
      <section className="mx-auto max-w-6xl px-5 py-16" id="pricing">
        <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("landing.pricingTitle")}
        </h2>
        <p className="mt-2 text-center text-[15px] text-ink-soft">{t("landing.pricingSubtitle")}</p>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-surface p-6 shadow-card",
                plan.highlight
                  ? "border-brand/50 ring-1 ring-brand/30"
                  : "border-line",
              )}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white shadow-card">
                  ★ {t("common.pro")}
                </span>
              )}
              <h3 className="text-[15px] font-semibold text-ink">{t(`common.${plan.id}`)}</h3>
              <p className="mt-1 text-[13px] text-ink-soft">{t(plan.descKey)}</p>
              <p className="mt-4">
                <span className="text-3xl font-bold tracking-tight text-ink">{plan.price}</span>
                <span className="text-[13px] text-ink-soft"> /{t("common.month")}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.items.map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-[13.5px] text-ink">
                    <Check
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        item.strong ? "text-brand" : "text-success",
                      )}
                      strokeWidth={2.5}
                    />
                    <span className={item.strong ? "font-medium" : undefined}>
                      {item.key ? t(item.key, { n: item.n ?? 0 }) : ""}
                    </span>
                  </li>
                ))}
              </ul>
              <a
                href="#/register"
                className={cn(
                  "mt-6 inline-flex h-11 items-center justify-center rounded-xl text-[14px] font-semibold transition-colors",
                  plan.highlight
                    ? "bg-brand text-white hover:bg-brand-strong"
                    : "border border-line bg-surface text-ink hover:bg-surface-2",
                )}
              >
                {t("landing.ctaStart")}
              </a>
            </div>
          ))}
        </div>

        {/* Edu bandı */}
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-brand/30 bg-gradient-to-r from-brand-soft/70 to-blue-soft/60 px-6 py-6 text-center sm:flex-row sm:text-left">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-card">
            <GraduationCap className="h-6 w-6" />
          </span>
          <div className="sm:ml-2">
            <p className="text-[15px] font-semibold text-ink">{t("landing.eduTitle")}</p>
            <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-soft">
              {t("landing.eduText")}
            </p>
          </div>
        </div>
      </section>

      {/* Alt bilgi */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-[12.5px] text-ink-soft sm:flex-row">
          <Logo className="text-[16px]" />
          <p>{t("landing.footer")}</p>
        </div>
      </footer>
    </div>
  );
}
