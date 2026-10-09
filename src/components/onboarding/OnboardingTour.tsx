import { useEffect, useState } from "react";
import {
  AudioLines,
  CalendarDays,
  Camera,
  GraduationCap,
  Layers,
  ListTodo,
  Mic,
  NotebookPen,
  Sparkles,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { PrimaryButton } from "../ui/PrimaryButton";

interface Step {
  icon: LucideIcon;
  tone: string;
  title: string;
  text: string;
  bullets?: string[];
}

const STEPS: Step[] = [
  {
    icon: Sparkles,
    tone: "bg-brand-soft text-brand-ink",
    title: "Quby.si'ye hoş geldin 👋",
    text: "Takvimin, görevlerin, notların, çalışma planın ve alışkanlıkların — hepsi tek bir sakin uygulamada. Hesabın şu an tamamen boş; bu kısa tur her şeyi 2 dakikada gösterir.",
  },
  {
    icon: CalendarDays,
    tone: "bg-blue-soft text-blue-ink",
    title: "Genel Bakış ve Takvim",
    text: "Günün tek ekranda: bugünün görevleri, saat 07:00'ten gece yarısına kadar zaman çizelgesi ve ilerlemen. Takvimde Gün / Hafta / Ay görünümleri arasında geçiş yapabilir, bir güne tıklayıp etkinlik ekleyebilirsin.",
    bullets: [
      "Zaman çizelgesi gece etkinliklerine kadar otomatik uzar",
      "Etkinlikler alan rengiyle (Üniversite, Kişisel, İş, Projeler) renklenir",
    ],
  },
  {
    icon: ListTodo,
    tone: "bg-coral-soft text-coral-ink",
    title: "Görevlerim ve Alanlarım",
    text: "Aklındaki her şeyi göreve çevir: öncelik, son tarih, saat ve alan seç. Sol menüdeki “Alanlarım” bölümü her alandaki bekleyen görev sayısını canlı gösterir; bir alana tıklarsan Görevlerim o alana göre filtrelenir.",
    bullets: [
      "Görevlere alt görev ekleyebilir, tek tıkla tamamlayabilirsin",
      "Tekrar tıklamak filtreyi kaldırır",
    ],
  },
  {
    icon: NotebookPen,
    tone: "bg-success-soft text-success-ink",
    title: "Hızlı Notlar ve Notlarım",
    text: "“Hızlı Notlar” aklına düşeni tek satırla yakalamanın yeridir; fotoğraf ve PDF de ekleyebilir, sonra göreve dönüştürebilirsin. “Notlarım” ise kalıcı notların: kategorilere ayır, ara, düzenle ve bir notu tam sayfa okuma görünümünde incele.",
    bullets: [
      "Fotoğraftan not: el yazısı/tahta/kitap sayfası fotoğrafı yükle — AI okuyup düzenli nota çevirir (şekil ve tabloları da açıklar)",
    ],
  },
  {
    icon: Layers,
    tone: "bg-brand-soft text-brand-ink",
    title: "Çalışma Kartları (AI)",
    text: "Ders notu fotoğrafı veya PDF yükle; Quby SuperIntelligent en önemli kavramlardan minik soru-yanıt kartları üretsin. Kartlara tıklayınca çevrilir; “Çalışmaya başla” ile tek tek ezber turu yaparsın.",
    bullets: ["Günlük kart hakkın: Bedava 20 · Pro 60 · Max sınırsız"],
  },
  {
    icon: Mic,
    tone: "bg-coral-soft text-coral-ink",
    title: "Ses ile Planla",
    text: "Genel Bakış'taki (veya sol menüdeki) “Ses ile Planla” düğmesine bas ve konuş: “Yarın 15'te spor, akşam 22'de kitap okuyacağım, salı işe gideceğim.” Sesin yazıya çevrilir, planın madde madde çıkar — düzenler, istemediklerini çıkarırsın ve ONAYLADIĞINDA takvimine işlenir.",
    bullets: ["Günlük hakkın: Bedava 3 · Pro 6 · Max 16"],
  },
  {
    icon: AudioLines,
    tone: "bg-yellow-soft text-yellow-ink",
    title: "Quby SuperIntelligent sohbeti",
    text: "Sağ alttaki parlak düğme, yapay zekâ asistanını açar. Hangi dilde yazarsan o dilde yanıtlar; fotoğraf da analizler. Sohbete “yarın 15'te toplantı ekle” yazarsan görev/etkinlik/notu doğrudan oluşturur ve “eklendi ✓” kartıyla gösterir.",
  },
  {
    icon: GraduationCap,
    tone: "bg-blue-soft text-blue-ink",
    title: "Çalışma Planım ve Alışkanlıklar",
    text: "Derslerini ekle, haftalık hedef süre koy; oturumları işaretledikçe ilerlemen dolar, sınavlarını geri sayımla takip et. Alışkanlıklar sayfasında küçük adımlar ve serilerle sürdürülebilir bir rutin kurarsın — suçluluk yok, sadece ilerleme.",
  },
  {
    icon: Wallet,
    tone: "bg-success-soft text-success-ink",
    title: "Krediler, planlar ve güvenlik",
    text: "AI işlemleri krediyle çalışır ve her hafta yenilenir: Bedava 20 · Pro 120 · Max 300. .edu e-postayla kayıt olursan Pro 3 ay ücretsiz. Tüm verilerin veritabanında uçtan uca şifreli saklanır (KVKK).",
    bullets: ["Planını istediğin zaman yükseltebilirsin; Yardım Merkezi'nde her şeyin rehberi var"],
  },
];

/** İlk giriş kullanım turu — adım adım, atlanabilir. */
export function OnboardingTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="qd-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 p-4 backdrop-blur-[2px] sm:items-center">
      <div className="qd-modal-in w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
        {/* Üst şerit */}
        <div className="relative flex items-center gap-3 border-b border-line bg-gradient-to-r from-brand-soft/70 to-blue-soft/50 px-5 py-4">
          <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", current.tone)}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">
              Kullanım Turu · {step + 1}/{STEPS.length}
            </p>
            <h2 className="text-[16px] font-semibold tracking-tight text-ink">{current.title}</h2>
          </div>
          <button
            type="button"
            aria-label="Turu kapat"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* İçerik */}
        <div className="px-5 py-5">
          <p className="text-[13.5px] leading-relaxed text-ink">{current.text}</p>
          {current.bullets && (
            <ul className="mt-3 space-y-1.5 rounded-xl bg-surface-2 px-3.5 py-3">
              {current.bullets.map((b) => (
                <li key={b} className="flex gap-2 text-[12.5px] leading-relaxed text-ink-soft">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand/70" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}

          {/* İlerleme noktaları */}
          <div className="mt-5 flex items-center justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Adım ${i + 1}`}
                onClick={() => setStep(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === step ? "w-6 bg-brand" : "w-1.5 bg-line hover:bg-ink-soft/40",
                )}
              />
            ))}
          </div>
        </div>

        {/* Alt bar */}
        <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3.5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              Turu atla
            </button>
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-xl border border-line px-3.5 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
              >
                Geri
              </button>
            )}
            <PrimaryButton onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}>
              {isLast ? "Başlayalım 🚀" : "İleri"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}
