export type CategoryId = "universite" | "kisisel" | "is" | "projeler";
export type Priority = "yuksek" | "orta" | "dusuk";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  category: CategoryId;
  priority: Priority;
  dueDate: string | null;
  dueTime: string | null;
  completed: boolean;
  subtasks: Subtask[];
  createdAt: string;
  updatedAt: string;
}

export interface CalEvent {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  category: CategoryId;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: CategoryId | null;
  updatedAt: string;
}

export interface InboxItem {
  id: string;
  content: string;
  source: "yazili" | "foto" | "fikir";
  status: "duzenlenmedi" | "gorev";
  attachment: { id: string; mime: string; original_name: string } | null;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  icon: string;
  color: "brand" | "blue" | "success" | "yellow" | "coral";
  days: string[];
  streak: number;
  todayDone: boolean;
}

export interface HabitsResponse {
  habits: Habit[];
  summary: {
    today: string;
    todayDone: number;
    total: number;
    bestStreak: number;
    totalCompleted: number;
  };
}

export interface Subject {
  id: string;
  name: string;
  weeklyGoalMin: number;
  minutesThisWeek: number;
  blocks: { weekday: number; start: string; end: string }[];
}

export interface Exam {
  id: string;
  title: string;
  exam_date: string;
}

export interface StudyOverview {
  week: { from: string; to: string };
  weeklyMinutes: number;
  todayMinutes: number;
  sessionsDone: number;
  goalSessions: number;
  subjects: Subject[];
  exams: Exam[];
}

export interface DashboardTask {
  id: string;
  title: string;
  category: CategoryId;
  priority: Priority;
  dueTime: string | null;
  completed: boolean;
  subtasks: { done: number; total: number };
}

export interface DashboardData {
  date: string;
  tasks: DashboardTask[];
  events: CalEvent[];
  focusMinutes: number;
  goal: { done: number; total: number };
  nextEvents: CalEvent[];
}

export interface UserPrefs {
  theme?: "acik" | "koyu" | "sistem";
  firstDay?: "pzt" | "paz";
  time24?: boolean;
  weekendHighlight?: boolean;
  dailyGoal?: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  hasPassword: boolean;
  hasGoogle: boolean;
  role: string;
  plan: "free" | "pro" | "max";
  planLabel: string;
  planExpires: number | null;
  prefs: UserPrefs;
  dailyGoal: number;
}

export interface AuthConfig {
  googleEnabled: boolean;
  smtpConfigured: boolean;
}
