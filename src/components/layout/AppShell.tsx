import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileDrawer, MobileTabBar } from "./MobileNavigation";
import { TaskFormModal } from "../tasks/TaskFormModal";
import { HelpModal } from "./HelpModal";
import { ChatPanel } from "../ai/ChatPanel";
import { VoicePlanModal } from "../voice/VoicePlanModal";
import { VOICE_PLAN_OPEN } from "../../lib/voicePlan";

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

  useEffect(() => {
    const open = () => setVoiceOpen(true);
    window.addEventListener(VOICE_PLAN_OPEN, open);
    return () => window.removeEventListener(VOICE_PLAN_OPEN, open);
  }, []);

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
    </div>
  );
}
