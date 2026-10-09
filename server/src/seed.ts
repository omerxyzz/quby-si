import { sql } from "./db.js";
import { encryptField } from "./crypto.js";

function isoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Yeni hesaba gerçekçi bir başlangıç paketi yükler (bugüne göre dinamik tarihlerle).
 * Varsayılan olarak KAPALI: yeni hesaplar boş başlar, kullanıcıya ilk girişte
 * kullanım turu gösterilir. SEED_DEMO=1 girilirse demo verisi yüklenir.
 */
export function seedStarterData(userId: string) {
  if (process.env.SEED_DEMO !== "1") return;
  const T = 0;
  const addTask = (
    title: string,
    category: string,
    priority: string,
    dueOffset: number | null,
    dueTime: string | null,
    completed = false,
    notes: string | null = null,
    subtasks: { title: string; done: boolean }[] = [],
  ) => {
    const id = crypto.randomUUID();
    sql.run(
      `INSERT INTO tasks (id, user_id, title, notes, category, priority, due_date, due_time, completed, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      id,
      userId,
      encryptField(title),
      encryptField(notes),
      category,
      priority,
      dueOffset === null ? null : isoDate(dueOffset),
      dueTime,
      completed ? 1 : 0,
    );
    subtasks.forEach((s, i) => {
      sql.run(
        "INSERT INTO subtasks (id, task_id, title, done, position) VALUES (?, ?, ?, ?, ?)",
        crypto.randomUUID(),
        id,
        encryptField(s.title),
        s.done ? 1 : 0,
        i,
      );
    });
    return id;
  };

  addTask("Bugünün planını gözden geçir", "kisisel", "orta", T, "09:00", false);
  addTask("Günlük işlerini tamamla", "is", "orta", T, "17:00", false, null, [
    { title: "Önemli e-postaları yanıtla", done: true },
    { title: "Yarının taslağını hazırla", done: false },
  ]);
  addTask("20 dakika okuma yap", "kisisel", "dusuk", T, "21:00", true);
  addTask("Yarınki toplantı için hazırlık", "is", "yuksek", T + 1, "10:00");
  addTask("Haftalık hedefleri belirle", "kisisel", "orta", T + 3, null);
  addTask("Uzun vadeli proje fikirlerini not et", "projeler", "dusuk", null, null);

  const addEvent = (title: string, offset: number, start: string, end: string, category: string) => {
    sql.run(
      "INSERT INTO events (id, user_id, title, date, start_time, end_time, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      userId,
      encryptField(title),
      isoDate(offset),
      start,
      end,
      category,
    );
  };

  addEvent("Odak çalışma bloğu", T, "09:00", "10:15", "universite");
  addEvent("Ekip toplantısı", T, "10:30", "11:30", "is");
  addEvent("Öğle molası", T, "12:00", "12:45", "kisisel");
  addEvent("Proje çalışması", T, "13:00", "14:30", "projeler");
  addEvent("İngilizce pratiği", T, "15:00", "15:45", "universite");
  addEvent("Serbest zaman", T, "16:30", "17:00", "kisisel");
  addEvent("Sabah sporu", T + 1, "08:00", "09:00", "kisisel");
  addEvent("Toplantı hazırlığı", T + 1, "11:00", "12:00", "is");

  const addNote = (title: string, content: string, category: string | null) => {
    sql.run(
      "INSERT INTO notes (id, user_id, title, content, category) VALUES (?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      userId,
      encryptField(title),
      encryptField(content),
      category,
    );
  };

  addNote(
    "Hoş geldin 👋",
    "Bu, ilk notun. Notları düzenleyebilir, silebilir ve kategorilere ayırabilirsin.\n\nSağ üstteki arama çubuğunu ve kategori filtresini denemeyi unutma.",
    "kisisel",
  );
  addNote(
    "Haftalık hedefler",
    "1. Her gün en az bir görev tamamla\n2. Haftada üç çalışma oturumu yap\n3. Notlarını düzenli tut",
    "kisisel",
  );

  const addInbox = (content: string, source: string, status: string) => {
    sql.run(
      "INSERT INTO inbox_items (id, user_id, content, source, status) VALUES (?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      userId,
      encryptField(content),
      source,
      status,
    );
  };

  addInbox("Fikir: haftalık geri dönüşüm rutini ekle", "fikir", "duzenlenmedi");
  addInbox("Market listesi: kahve, meyve, ekmek", "yazili", "duzenlenmedi");

  const habits: { title: string; icon: string; color: string; days: number[] }[] = [
    { title: "20 dakika kitap oku", icon: "book", color: "brand", days: [-6, -5, -4, -3, -2] },
    { title: "Günlük planını gözden geçir", icon: "plan", color: "blue", days: [-6, -5, -4, -3, -2, -1] },
    { title: "Su içmeyi hatırla", icon: "su", color: "success", days: [-5, -3, -2, -1] },
    { title: "15 dakika tekrar yap", icon: "tekrar", color: "yellow", days: [-4, -3, -2] },
    // Not: bedava planın alışkanlık limiti 5; örnekler 4'te tutulur (yer açılır).
  ];
  habits.forEach((habit, index) => {
    const habitId = crypto.randomUUID();
    sql.run(
      "INSERT INTO habits (id, user_id, title, icon, color, position) VALUES (?, ?, ?, ?, ?, ?)",
      habitId,
      userId,
      encryptField(habit.title),
      habit.icon,
      habit.color,
      index,
    );
    for (const day of habit.days) {
      sql.run("INSERT OR IGNORE INTO habit_days (habit_id, date) VALUES (?, ?)", habitId, isoDate(day));
    }
  });

  const subjects: { name: string; goal: number; blocks: { weekday: number; start: string; end: string }[]; sessions: { day: number; minutes: number }[] }[] = [
    {
      name: "Matematik",
      goal: 240,
      blocks: [
        { weekday: 0, start: "09:00", end: "10:30" },
        { weekday: 2, start: "09:00", end: "10:30" },
        { weekday: 4, start: "09:00", end: "10:15" },
      ],
      sessions: [
        { day: -6, minutes: 90 },
        { day: -4, minutes: 45 },
      ],
    },
    {
      name: "İngilizce",
      goal: 180,
      blocks: [
        { weekday: 1, start: "10:00", end: "11:30" },
        { weekday: 3, start: "15:00", end: "16:00" },
      ],
      sessions: [{ day: -5, minutes: 60 }],
    },
    // Not: bedava planın ders limiti 3; örnek dersler 2'de tutulur (kullanıcı ekleyebilsin).
  ];
  subjects.forEach((subject) => {
    const subjectId = crypto.randomUUID();
    sql.run(
      "INSERT INTO subjects (id, user_id, name, weekly_goal_min) VALUES (?, ?, ?, ?)",
      subjectId,
      userId,
      encryptField(subject.name),
      subject.goal,
    );
    for (const block of subject.blocks) {
      sql.run(
        "INSERT INTO study_blocks (id, subject_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?, ?)",
        crypto.randomUUID(),
        subjectId,
        block.weekday,
        block.start,
        block.end,
      );
    }
    for (const session of subject.sessions) {
      sql.run(
        "INSERT INTO study_sessions (id, user_id, subject_id, date, minutes) VALUES (?, ?, ?, ?, ?)",
        crypto.randomUUID(),
        userId,
        subjectId,
        isoDate(session.day),
        session.minutes,
      );
    }
  });

  sql.run(
    "INSERT INTO exams (id, user_id, title, exam_date) VALUES (?, ?, ?, ?)",
    crypto.randomUUID(),
    userId,
    encryptField("Fizik ara sınavı"),
    isoDate(T + 3),
  );
  sql.run(
    "INSERT INTO exams (id, user_id, title, exam_date) VALUES (?, ?, ?, ?)",
    crypto.randomUUID(),
    userId,
    encryptField("Matematik sınavı"),
    isoDate(T + 10),
  );
}
