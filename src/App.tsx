import { useEffect } from "react";
import { useHashRouter } from "./router";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { I18nProvider, useI18n } from "./i18n";
import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { CalendarPage } from "./pages/CalendarPage";
import { TasksPage } from "./pages/TasksPage";
import { InboxPage } from "./pages/InboxPage";
import { NotesPage } from "./pages/NotesPage";
import { StudyPage } from "./pages/StudyPage";
import { CardsPage } from "./pages/CardsPage";
import { HabitsPage } from "./pages/HabitsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AdminPage } from "./pages/AdminPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage, RegisterPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from "./pages/auth/AuthPages";

const PUBLIC_ROUTES = ["/", "/login", "/register", "/verify", "/forgot", "/reset"];

const ROUTES: Record<string, () => React.ReactElement> = {
  "/dashboard": DashboardPage,
  "/calendar": CalendarPage,
  "/tasks": TasksPage,
  "/inbox": InboxPage,
  "/notes": NotesPage,
  "/study": StudyPage,
  "/cards": CardsPage,
  "/habits": HabitsPage,
  "/settings": SettingsPage,
  "/admin": AdminPage,
};

const TITLE_KEYS: Record<string, string> = {
  "/dashboard": "page.dashboard.title",
  "/calendar": "page.calendar.title",
  "/tasks": "page.tasks.title",
  "/inbox": "page.inbox.title",
  "/notes": "page.notes.title",
  "/study": "page.study.title",
  "/cards": "page.cards.title",
  "/habits": "page.habits.title",
  "/settings": "page.settings.title",
  "/admin": "admin.title",
};

function Shell() {
  const { path, navigate } = useHashRouter();
  const { user, loading } = useAuth();
  const { t, lang } = useI18n();
  const route = path.split("?")[0];
  const isPublic = PUBLIC_ROUTES.includes(route);
  const isAdminRoute = route === "/admin";
  // Yönetici olmayan üyeler yönetim sayfasına giremez.
  const Page =
    ROUTES[route] ?? DashboardPage;
  const allowed = !isAdminRoute || user?.role === "admin";
  const title = t(TITLE_KEYS[route] ?? "page.dashboard.title");

  useEffect(() => {
    document.title = user ? `${title} · Quby.si` : "Quby.si";
  }, [title, user, lang]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas">
        <div className="h-10 w-40 animate-pulse rounded-xl bg-surface-2" />
      </div>
    );
  }

  if (!user && !isPublic) {
    return <LoginPage />;
  }
  if (user && (isPublic || route === "/")) {
    window.location.hash = "/dashboard";
    return null;
  }
  if (!user) {
    if (route === "/") return <LandingPage />;
    if (route === "/register") return <RegisterPage />;
    if (route === "/verify") return <VerifyEmailPage />;
    if (route === "/forgot") return <ForgotPasswordPage />;
    if (route === "/reset") return <ResetPasswordPage />;
    return <LoginPage />;
  }
  if (!allowed) {
    window.location.hash = "/dashboard";
    return null;
  }

  return (
    <AppShell current={route} title={title} onNavigate={navigate}>
      <Page />
    </AppShell>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </I18nProvider>
  );
}
