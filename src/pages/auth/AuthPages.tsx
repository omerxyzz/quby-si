import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../auth/AuthContext";
import { useI18n } from "../../i18n";
import { LanguageSwitcher } from "../../i18n/LanguageSwitcher";
import { ArrowLeft } from "lucide-react";
import { Logo } from "../../components/ui/Logo";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { inputStyles } from "../../lib/utils";

function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-7 flex items-center justify-between">
          <a
            href="#/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </a>
          <LanguageSwitcher />
        </div>
        <div className="mb-7 flex justify-center">
          <Logo className="text-[24px]" />
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-soft sm:p-8">
          <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-5 text-center text-[11.5px] text-ink-soft">
          Gününü sakin ve düzenli planla.
        </p>
      </div>
    </div>
  );
}

function GoogleButton({ enabled }: { enabled: boolean }) {
  const { t } = useI18n();
  if (!enabled) return null;
  return (
    <>
      <div className="my-5 flex items-center gap-3 text-[11px] text-ink-soft">
        <span className="h-px flex-1 bg-line" /> veya <span className="h-px flex-1 bg-line" />
      </div>
      <a
        href="/api/auth/google"
        className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface text-sm font-medium text-ink transition-colors hover:bg-surface-2"
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.2-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.02.15 3.5 2.7.24.02c2.2-2 3.5-5 3.5-8.6" />
          <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.14.01-3.6 2.8-.05.13C3.4 21.3 7.4 24 12 24" />
          <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.01-.16L1.5 6.7l-.12.06C.5 8.3 0 10.1 0 12s.5 3.7 1.4 5.2l3.8-2.8" />
          <path fill="#EB4335" d="M12 4.6c2.2 0 3.7.9 4.5 1.7l3.3-3.2C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.8l3.8 2.8c1-2.9 3.7-5 6.8-5" />
        </svg>
        {t("auth.google")}
      </a>
    </>
  );
}

export function LoginPage() {
  const { login, config } = useAuth();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const urlError = typeof window !== "undefined"
    ? new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("error")
    : null;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      window.location.hash = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş başarısız.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <form onSubmit={onSubmit} className="space-y-3.5">
        {(error || urlError) && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">
            {error ?? urlError}
          </p>
        )}
        <input
          type="email"
          required
          autoComplete="email"
          placeholder={t("auth.email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputStyles}
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder={t("auth.password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputStyles}
        />
        <PrimaryButton type="submit" className="w-full" disabled={busy}>
          {busy ? t("common.saving") : t("common.login")}
        </PrimaryButton>
      </form>
      <GoogleButton enabled={config?.googleEnabled ?? false} />
      <p className="mt-6 text-center text-[13px] text-ink-soft">
        {t("auth.noAccount")}{" "}
        <a href="#/register" className="font-medium text-brand-ink hover:text-brand">
          {t("common.register")}
        </a>
      </p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register, config } = useAuth();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8 || !/\d/.test(password)) {
      setError("Şifre en az 8 karakter olmalı ve bir rakam içermeli.");
      return;
    }
    setBusy(true);
    try {
      const message = await register(name, email, password);
      setInfo(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt başarısız.");
    } finally {
      setBusy(false);
    }
  };

  if (info) {
    return (
      <AuthLayout title="Neredeyse hazır" subtitle="Son bir adım kaldı.">
        <div className="rounded-xl bg-success-soft px-4 py-3.5 text-[13px] leading-relaxed text-success-ink">
          {info}
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-ink-soft">
          Geliştirme modunda e-posta gönderimi kapalıysa doğrulama bağlantısı
          sunucudaki <code className="rounded bg-surface-2 px-1 py-0.5 text-[11.5px]">server/outbox</code> klasörüne yazılır.
        </p>
        <a
          href="#/login"
          className="mt-5 flex h-10 items-center justify-center rounded-xl bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          Giriş sayfasına git
        </a>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
      <form onSubmit={onSubmit} className="space-y-3.5">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">
            {error}
          </p>
        )}
        <input
          type="text"
          required
          minLength={2}
          autoComplete="name"
          placeholder={t("auth.name")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputStyles}
        />
        <input
          type="email"
          required
          autoComplete="email"
          placeholder={t("auth.email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputStyles}
        />
        <input
          type="password"
          required
          autoComplete="new-password"
          placeholder={t("auth.passwordHint")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputStyles}
        />
        <PrimaryButton type="submit" className="w-full" disabled={busy}>
          {busy ? t("common.saving") : t("common.register")}
        </PrimaryButton>
      </form>
      <GoogleButton enabled={config?.googleEnabled ?? false} />
      <p className="mt-6 text-center text-[13px] text-ink-soft">
        {t("auth.hasAccount")}{" "}
        <a href="#/login" className="font-medium text-brand-ink hover:text-brand">
          {t("common.login")}
        </a>
      </p>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const { t } = useI18n();
  const [state, setState] = useState<"working" | "ok" | "fail">("working");
  const [message, setMessage] = useState("");
  // Doğrulama isteği yalnızca bir kez gönderilmeli (token tek kullanımlık;
  // StrictMode'un çift mount'ında ikinci istek yanlış hata göstermesin).
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("token");
    if (!token) {
      setState("fail");
      setMessage("Doğrulama bağlantısı eksik.");
      return;
    }
    api
      .post("/auth/verify-email", { token })
      .then(() => setState("ok"))
      .catch((err) => {
        setState("fail");
        setMessage(err instanceof Error ? err.message : "Doğrulama başarısız.");
      });
  }, []);

  return (
    <AuthLayout title={t("auth.verifyTitle")} subtitle={t("auth.verifySubtitle")}>
      {state === "working" && (
        <div className="space-y-3">
          <div className="h-2 w-2/3 animate-pulse rounded-full bg-line" />
          <div className="h-2 w-1/2 animate-pulse rounded-full bg-line" />
        </div>
      )}
      {state === "ok" && (
        <>
          <div className="rounded-xl bg-success-soft px-4 py-3.5 text-[13px] text-success-ink">
            {t("auth.verifyOk")}
          </div>
          <a
            href="#/login"
            className="mt-5 flex h-10 items-center justify-center rounded-xl bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            {t("auth.verifyLogin")}
          </a>
        </>
      )}
      {state === "fail" && (
        <>
          <div className="rounded-xl bg-coral-soft px-4 py-3.5 text-[13px] text-coral-ink">
            {message}
          </div>
          <a
            href="#/login"
            className="mt-5 flex h-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-medium text-ink transition-colors hover:bg-surface-2"
          >
            Giriş sayfasına dön
          </a>
        </>
      )}
    </AuthLayout>
  );
}
