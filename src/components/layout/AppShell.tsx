import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileDrawer, MobileTabBar } from "./MobileNavigation";
import { TaskFormModal } from "../tasks/TaskFormModal";
import { HelpModal } from "./HelpModal";
import { ChatPanel } from "../ai/ChatPanel";
import { VoicePlanModal } from "../voice/VoicePlanModal";
import { OnboardingTour } from "../onboarding/OnboardingTour";
import { VOICE_PLAN_OPEN } from "../../lib/voicePlan";
import { ONBOARDING_OPEN, isTourDone, markTourDone } from "../../lib/onboarding";
import { track } from "../../lib/analytics";
import { useAuth } from "../../auth/AuthContext";

export function AppShell({
  current,
  title,
  onNavigate,
  children,
}: {
  current: string;
  title: string;
  onNavigate: (route: string) => void;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const open = () => {
      setVoiceOpen(true);
      track("voice_open");
    };
    window.addEventListener(VOICE_PLAN_OPEN, open);
    return () => window.removeEventListener(VOICE_PLAN_OPEN, open);
  }, []);

  // Yardım Merkezi'nden tekrar açma
  useEffect(() => {
    const open = () => setTourOpen(true);
    window.addEventListener(ONBOARDING_OPEN, open);
    return () => window.removeEventListener(ONBOARDING_OPEN, open);
  }, []);

  // İlk giriş: kullanım turu (tarayıcıda bir kez)
  useEffect(() => {
    if (user && !isTourDone(user.id)) setTourOpen(true);
  }, [user]);

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar
        current={current}
        onNavigate={onNavigate}
        onNewTask={() => setNewTaskOpen(true)}
        onHelp={() => setHelpOpen(true)}
        onVoicePlan={() => setVoiceOpen(true)}
      />

      <MobileDrawer
        open={drawerOpen}
        current={current}
        onClose={() => setDrawerOpen(false)}
        onNavigate={onNavigate}
        onNewTask={() => setNewTaskOpen(true)}
        onHelp={() => setHelpOpen(true)}
        onVoicePlan={() => setVoiceOpen(true)}
      />

      <div className="lg:pl-[248px]">
        <Header title={title} onOpenMenu={() => setDrawerOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 pb-24 md:px-8 md:py-8 lg:pb-8">
          {children}
        </main>
        <MobileTabBar
          current={current}
          onNavigate={onNavigate}
          onOpenMore={() => setDrawerOpen(true)}
        />
      </div>

      <ChatPanel />
      <TaskFormModal open={newTaskOpen} onClose={() => setNewTaskOpen(false)} onSaved={() => undefined} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <VoicePlanModal open={voiceOpen} onClose={() => setVoiceOpen(false)} />
      <OnboardingTour
        open={tourOpen}
        onClose={() => {
          setTourOpen(false);
          if (user) markTourDone(user.id);
        }}
      />
    </div>
  );
}
