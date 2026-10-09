/**
 * /en/ ve /de/ yolları için sunucu tarafında yerelleştirilmiş HTML.
 * Arama motorları JavaScript çalıştırmadan doğru dilde başlık/açıklama/içerik görür.
 */

const MAIN_STYLE =
  'font-family: Arial, Helvetica, sans-serif; max-width: 720px; margin: 0 auto; padding: 48px 20px; color: #202333; background: #f8f9fc; min-height: 100vh;';

const MAIN_EN = `<main style="${MAIN_STYLE}">
  <p style="font-size: 28px; font-weight: 700; margin: 0 0 8px;"><span style="color: #7567f8;">Q</span>uby.si</p>
  <h1 style="font-size: 32px; line-height: 1.25; margin: 16px 0 12px;">Plan your day, calmly — calendar, tasks, notes and AI in one app</h1>
  <p style="font-size: 16px; line-height: 1.7; color: #4a4f63;">
    Quby.si brings your calendar, tasks, notes, study plan and habits together in one calm personal productivity app.
    Plan by voice, turn photos into notes, generate study flashcards with AI. No credit card required.
  </p>
  <p style="margin: 24px 0;"><a href="https://quby.si/#/register" style="background: #7567f8; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; display: inline-block;">Start for free</a></p>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Everything in one app</h2>
  <ul style="font-size: 14.5px; line-height: 1.9; color: #4a4f63; padding-left: 20px;">
    <li><strong>Smart calendar:</strong> day, week and month views with calm category colors</li>
    <li><strong>Task management:</strong> priorities, subtasks, categories, overdue tracking</li>
    <li><strong>AI assistant (Quby SuperIntelligent):</strong> chat in any language, photo analysis, create tasks from chat</li>
    <li><strong>Plan by voice:</strong> speak → proposed plan → approve → added to your calendar</li>
    <li><strong>Note from photo:</strong> handwriting, boards, book pages → tidy notes with figures explained</li>
    <li><strong>AI study cards:</strong> tiny Q&A flashcards from PDFs and photos</li>
    <li><strong>Quick Notes, Notes, Study Plan, Habits</strong> and more</li>
  </ul>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Plans</h2>
  <ul style="font-size: 14.5px; line-height: 1.9; color: #4a4f63; padding-left: 20px;">
    <li><strong>Free ($0):</strong> 20 AI credits/week, 3 voice plans/day, 20 study cards/day</li>
    <li><strong>Pro ($5/mo):</strong> 120 credits/week, 6 voice plans/day, note-from-photo, 60 cards/day</li>
    <li><strong>Max ($25/mo):</strong> 300 credits/week, unlimited cards, 16 voice plans/day</li>
    <li><strong>Students:</strong> Pro free for 3 months with a .edu email</li>
  </ul>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Your data belongs to you</h2>
  <p style="font-size: 14.5px; line-height: 1.7; color: #4a4f63;">
    All personal data is stored end-to-end encrypted with AES-256. Available in Turkish, English and German.
  </p>
  <p style="font-size: 14.5px; margin-top: 28px;">
    <a href="https://quby.si/#/register" style="color: #5a4bd1; font-weight: 600;">Try it free now →</a>
  </p>
</main>`;

const MAIN_DE = `<main style="${MAIN_STYLE}">
  <p style="font-size: 28px; font-weight: 700; margin: 0 0 8px;"><span style="color: #7567f8;">Q</span>uby.si</p>
  <h1 style="font-size: 32px; line-height: 1.25; margin: 16px 0 12px;">Plane deinen Tag ruhig — Kalender, Aufgaben, Notizen und KI in einer App</h1>
  <p style="font-size: 16px; line-height: 1.7; color: #4a4f63;">
    Quby.si vereint Kalender, Aufgaben, Notizen, Lernplan und Gewohnheiten in einer ruhigen Produktivitäts-App.
    Per Sprache planen, Fotos in Notizen verwandeln, KI-Lernkarten erstellen. Keine Kreditkarte nötig.
  </p>
  <p style="margin: 24px 0;"><a href="https://quby.si/#/register" style="background: #7567f8; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; display: inline-block;">Kostenlos starten</a></p>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Alles in einer App</h2>
  <ul style="font-size: 14.5px; line-height: 1.9; color: #4a4f63; padding-left: 20px;">
    <li><strong>Smarter Kalender:</strong> Tages-, Wochen- und Monatsansichten mit ruhigen Farbakzenten</li>
    <li><strong>Aufgabenverwaltung:</strong> Prioritäten, Teilaufgaben, Kategorien, Überfälligkeits-Tracking</li>
    <li><strong>KI-Assistent (Quby SuperIntelligent):</strong> Chat in jeder Sprache, Fotoanalyse, Aufgaben aus dem Chat</li>
    <li><strong>Per Sprache planen:</strong> sprechen → Planvorschlag → bestätigen → im Kalender</li>
    <li><strong>Notiz aus Foto:</strong> Handschrift, Tafel, Buchseiten → saubere Notizen mit Abbildungen</li>
    <li><strong>KI-Lernkarten:</strong> kleine Frage-Antwort-Karten aus PDFs und Fotos</li>
    <li><strong>Schnellnotizen, Notizen, Lernplan, Gewohnheiten</strong> und mehr</li>
  </ul>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Tarife</h2>
  <ul style="font-size: 14.5px; line-height: 1.9; color: #4a4f63; padding-left: 20px;">
    <li><strong>Free ($0):</strong> 20 KI-Credits/Woche, 3 Sprachplanungen/Tag, 20 Lernkarten/Tag</li>
    <li><strong>Pro ($5/Monat):</strong> 120 Credits/Woche, 6 Sprachplanungen/Tag, Notiz-aus-Foto, 60 Karten/Tag</li>
    <li><strong>Max ($25/Monat):</strong> 300 Credits/Woche, unbegrenzte Karten, 16 Sprachplanungen/Tag</li>
    <li><strong>Studierende:</strong> Pro 3 Monate gratis mit .edu-E-Mail</li>
  </ul>
  <h2 style="font-size: 20px; margin: 28px 0 8px;">Deine Daten gehören dir</h2>
  <p style="font-size: 14.5px; line-height: 1.7; color: #4a4f63;">
    Alle persönlichen Daten werden Ende-zu-Ende mit AES-256 verschlüsselt. Verfügbar auf Türkisch, Englisch und Deutsch.
  </p>
  <p style="font-size: 14.5px; margin-top: 28px;">
    <a href="https://quby.si/#/register" style="color: #5a4bd1; font-weight: 600;">Jetzt kostenlos testen →</a>
  </p>
</main>`;

interface LangMeta {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogLocale: string;
  main: string;
}

const META: Record<"en" | "de", LangMeta> = {
  en: {
    title: "Quby.si — Calendar, Tasks, Notes & AI | Personal Productivity App",
    description:
      "Quby.si: calendar, tasks, notes, study plan, habits and an AI assistant in one app. Voice planning, note-from-photo, AI flashcards. Start free — Pro free 3 months with .edu email.",
    ogTitle: "Quby.si — Calendar, Tasks, Notes & AI",
    ogDescription:
      "Plan your day calmly: calendar, tasks, notes, study cards and an AI assistant in one app. Plan by voice, turn photos into notes. Start free.",
    ogLocale: "en_US",
    main: MAIN_EN,
  },
  de: {
    title: "Quby.si — Kalender, Aufgaben, Notizen & KI | Produktivitäts-App",
    description:
      "Quby.si: Kalender, Aufgaben, Notizen, Lernplan, Gewohnheiten und KI-Assistent in einer App. Sprachplanung, Notiz-aus-Foto, KI-Lernkarten. Kostenlos starten — mit .edu-E-Mail 3 Monate Pro gratis.",
    ogTitle: "Quby.si — Kalender, Aufgaben, Notizen & KI",
    ogDescription:
      "Plane deinen Tag ruhig: Kalender, Aufgaben, Notizen, Lernkarten und KI-Assistent in einer App. Per Sprache planen, Fotos in Notizen. Kostenlos starten.",
    ogLocale: "de_DE",
    main: MAIN_DE,
  },
};

/** index.html'i istenen dile göre sunucu tarafında dönüştürür. */
export function localizeHtml(html: string, lang: "en" | "de"): string {
  const meta = META[lang];
  const base = "https://quby.si";
  let out = html;

  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${meta.title}</title>`);
  out = out.replace(
    /(<meta\s+name="description"\s+content=")[^"]*(")/,
    `$1${meta.description}$2`,
  );
  out = out.replace(
    /(<meta\s+property="og:title"\s+content=")[^"]*(")/,
    `$1${meta.ogTitle}$2`,
  );
  out = out.replace(
    /(<meta\s+property="og:description"\s+content=")[^"]*(")/,
    `$1${meta.ogDescription}$2`,
  );
  out = out.replace(
    /(<meta\s+property="og:locale"\s+content=")[^"]*(")/,
    `$1${meta.ogLocale}$2`,
  );
  out = out.replace(
    /(<meta\s+property="og:url"\s+content=")[^"]*(")/,
    `$1${base}/${lang}/$2`,
  );
  out = out.replace(
    /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/,
    `$1${meta.ogTitle}$2`,
  );
  out = out.replace(
    /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/,
    `$1${meta.ogDescription}$2`,
  );
  out = out.replace(
    /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
    `$1${base}/${lang}/$2`,
  );
  // Statik ön-yüklenmiş blok yerini diline göre değiştir.
  out = out.replace(/<main style="[^"]*">[\s\S]*?<\/main>/, meta.main);
  return out;
}
