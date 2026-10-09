/**
 * Birinci parti ziyaretçi analitiği izleyicisi.
 * Ziyaretçi/oturum kimlikleri istemcide üretilir; IP ve ham user-agent saklanmaz.
 * Sunucu: POST /api/analytics/track (CSRF muaf — sendBeacon uyumlu).
 */

const VID_KEY = "qd_aid";
const SID_KEY = "qd_sid";
const UTM_KEY = "qd_utm";

function uid(): string {
  return crypto.randomUUID?.() ?? `a${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
}

function visitorId(): string {
  try {
    let v = localStorage.getItem(VID_KEY);
    if (!v) {
      v = uid();
      localStorage.setItem(VID_KEY, v);
    }
    return v;
  } catch {
    return "anon";
  }
}

function sessionId(): string {
  try {
    let s = sessionStorage.getItem(SID_KEY);
    if (!s) {
      s = uid();
      sessionStorage.setItem(SID_KEY, s);
    }
    return s;
  } catch {
    return "tab";
  }
}

/** UTM parametrelerini ilk görüntülemede yakala, oturum boyunca taşır. */
function captureUtm(): { us?: string; um?: string; uc?: string } {
  try {
    const saved = sessionStorage.getItem(UTM_KEY);
    if (saved) return JSON.parse(saved) as { us?: string; um?: string; uc?: string };
    const q = new URLSearchParams(window.location.search);
    const utm = {
      us: q.get("utm_source") ?? undefined,
      um: q.get("utm_medium") ?? undefined,
      uc: q.get("utm_campaign") ?? undefined,
    };
    if (utm.us || utm.um || utm.uc) sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
    return utm;
  } catch {
    return {};
  }
}

let uidUser: string | null = null;
let lastBeat = Date.now();
let activeMs = 0;
let utmCache: { us?: string; um?: string; uc?: string } = {};

function currentPath(): string {
  const base = window.location.pathname === "/en/" || window.location.pathname === "/de/"
    ? window.location.pathname
    : "";
  return (base + (window.location.hash || "#/")).slice(0, 160);
}

function send(payload: Record<string, unknown>, beacon = false): void {
  const body = JSON.stringify({
    vid: visitorId(),
    sid: sessionId(),
    uid: uidUser,
    ua: navigator.userAgent,
    events: payload.events,
  });
  if (beacon && "sendBeacon" in navigator) {
    navigator.sendBeacon("/api/analytics/track", new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

interface TrackEvent {
  t: string;
  ts?: number;
  p?: string;
  r?: string;
  us?: string;
  um?: string;
  uc?: string;
  l?: string;
  w?: number;
  d?: number;
  m?: string;
}

function baseEvent(t: string, extra: Partial<TrackEvent> = {}): TrackEvent {
  return {
    t,
    ts: Date.now(),
    l: document.documentElement.lang || navigator.language?.slice(0, 2) || "tr",
    w: window.innerWidth,
    ...utmCache,
    ...extra,
  };
}

function sendEvents(events: TrackEvent[], beacon = false): void {
  send({ events }, beacon);
}

/** Özel olay: kayıt, giriş, CTA tıklaması vb. */
export function track(type: string, meta?: string): void {
  try {
    sendEvents([baseEvent(type, { p: currentPath(), m: meta })]);
  } catch {
    /* sessiz */
  }
}

/** Giriş yapmış kullanıcının kimliğini izleyiciye bildir. */
export function identifyUser(userId: string | null): void {
  uidUser = userId;
}

function pageview(): void {
  sendEvents([
    baseEvent("pageview", {
      p: currentPath(),
      r: document.referrer ? new URL(document.referrer).hostname : undefined,
    }),
  ]);
}

let started = false;

/** main.tsx içinde bir kez çağrılır. */
export function initAnalytics(): void {
  if (started) return;
  started = true;
  try {
    utmCache = captureUtm();
    const isNewSession = !sessionStorage.getItem("qd_seen");
    sessionStorage.setItem("qd_seen", "1");

    sendEvents([
      baseEvent("session_start", { p: currentPath(), r: document.referrer ? new URL(document.referrer).hostname : undefined }),
      ...(isNewSession ? [] : []),
    ]);
    pageview();

    window.addEventListener("hashchange", pageview);

    // Etkin geçirilen süre: 45 sn'de bir "ping" (görünürken).
    window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      const delta = Math.min(120_000, now - lastBeat);
      lastBeat = now;
      activeMs += delta;
      sendEvents([baseEvent("ping", { p: currentPath(), d: delta })]);
    }, 45_000);

    document.addEventListener("visibilitychange", () => {
      lastBeat = Date.now();
    });

    // Sekme kapanırken kalan süreyi gönder.
    window.addEventListener("pagehide", () => {
      const delta = Math.min(120_000, Date.now() - lastBeat);
      sendEvents([baseEvent("duration", { p: currentPath(), d: delta })], true);
    });
  } catch {
    /* analitik hiçbir zaman akışı bozmasın */
  }
}
