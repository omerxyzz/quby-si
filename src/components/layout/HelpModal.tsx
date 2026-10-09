import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  CreditCard,
  GraduationCap,
  Keyboard,
  ListTodo,
  Mail,
  Mic,
  Sparkles,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { ModalVisual } from "../ui/ModalVisual";
import { openOnboarding } from "../../lib/onboarding";

interface Topic {
  icon: typeof ListTodo;
  title: string;
  lines: string[];
}

const TOPICS: Topic[] = [
  {
    icon: BookOpen,
    title: "Quby.si'ye yeni başlayanlar için rehber",
    lines: [
      "1. Görevlerim sayfasından aklındaki her şeyi görev olarak gir; öncelik ve alan (Üniversite, Kişisel, İş, Projeler) seç.",
      "2. Takvimde güne, haftaya ve aya bak; etkinlik eklerken saat aralığı belirt.",
      "3. Genel Bakış sayfası gününü tek bakışta gösterir: bugünün görevleri, zaman çizelgesi ve ilerlemen.",
      "4. Her şey cihazından çıkış yapsan bile hesabında şifreli şekilde saklanır.",
    ],
  },
  {
    icon: Mic,
    title: "Ses ile Planla nasıl çalışır?",
    lines: [
      "Genel Bakış sayfasındaki “Ses ile Planla” düğmesine bas, mikrofona konuş ve kaydı bitir.",
      "Örnek: “Bugün öğlen 15'te spor, akşam 22'de kitap okuyacağım, salı günü işe gideceğim.”",
      "Sesin yazıya çevrilir, planın madde madde çıkarılır; saatli olanlar etkinlik, saat sizdeki olanlar görev olur.",
      "Öneriyi düzenleyebilir, madde çıkarabilirsin — Onayla demeden hiçbir şey takvimine işlenmez.",
      "Günlük kullanım hakkın: Bedava 3, Pro 6, Max 16 plan. Haklar her gün yenilenir.",
    ],
  },
  {
    icon: Sparkles,
    title: "AI kredileri ve fotoğraftan not",
    lines: [
      "Sohbet (1 kredi), fotoğraflı sohbet (2) ve fotoğraftan not (3) işlemleri kredi harcar.",
      "Haftalık kredin: Bedava 20, Pro 120, Max 300 — her hafta yenilenir, kalan kredi panelde görünür.",
      "Fotoğraftan not: Notlarım → “Fotoğraftan not” ile el yazısı, tahta ya da kitap sayfası fotoğrafı yükle; yazı ve şekiller düzenli nota dönüşür.",
      "Asistanın adı Quby SuperIntelligent; hangi dilde yazarsan o dilde yanıtlar.",
    ],
  },
  {
    icon: ListTodo,
    title: "Görev oluşturma ve planlama",
    lines: [
      "Yeni görev düğmesi veya Görevlerim sayfasından görev ekle; son tarih, saat, öncelik ve alan seçebilirsin.",
      "Göreve alt görevler ekleyip tek tıkla tamamlayabilirsin; tamamlananlar listenin altına iner.",
      "Hızlı Notlar sayfasında aklına düşenleri tek satırla yakala; fotoğraf/PDF ekleyebilir, sonra göreve dönüştürebilirsin.",
    ],
  },
  {
    icon: GraduationCap,
    title: "Çalışma planı kurma",
    lines: [
      "Çalışma Planım sayfasında derslerini (konu başlıklarıyla) ekle.",
      "Her derse haftalık hedef süre koy; oturumlarını işaretledikçe ilerleme çubuğu dolar.",
      "Sınav tarihlerini ekleyerek geri sayımı takip edebilirsin.",
    ],
  },
  {
    icon: CreditCard,
    title: "Planlar ve limitler",
    lines: [
      "Bedava ($0): 20 haftalık AI kredisi, günlük 3 sesli plan, temel görev/not limitleri.",
      "Pro ($5/ay): 120 haftalık kredi, günlük 6 sesli plan, fotoğraftan not, yüksek limitler.",
      "Max ($25/ay): 300 haftalık kredi, günlük 16 sesli plan, her şey sınırsız.",
      "Öğrenciysen .edu uzantılı e-posta ile kayıt olursan Pro 3 ay ücretsiz.",
    ],
  },
  {
    icon: Keyboard,
    title: "İpuçları",
    lines: [
      "Sağ alttaki yuvarlak düğme Quby SuperIntelligent sohbetini açar; fotoğraf da yükleyebilirsin.",
      "Ayarlar → Görünüm'ten açık/koyu temayı, dil ayarından Türkçe/İngilizce/Almancayı seçebilirsin.",
      "Takvimde bir güne tıklayarak o güne hızlıca etkinlik ekleyebilirsin.",
    ],
  },
];

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [openTopic, setOpenTopic] = useState<number | null>(0);

  return (
    <ModalVisual open={open} onClose={onClose} title="Yardım Merkezi" maxWidth="max-w-lg">
      <p className="text-[13px] leading-relaxed text-ink-soft">
        Bir konuya dokun, ayrıntılar açılır.
      </p>
      <div className="mt-4 space-y-1">
        {TOPICS.map((topic, idx) => {
          const Icon = topic.icon;
          const expanded = openTopic === idx;
          return (
            <div key={topic.title} className="rounded-xl">
              <button
                type="button"
                onClick={() => setOpenTopic(expanded ? null : idx)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex-1 text-[13px] font-medium text-ink">{topic.title}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-ink-soft/60 transition-transform",
                    expanded && "rotate-180",
                  )}
                />
              </button>
              {expanded && (
                <ul className="mb-1 ml-14 mr-3 space-y-1.5 rounded-xl bg-surface-2 px-3.5 py-3">
                  {topic.lines.map((line) => (
                    <li key={line} className="flex gap-2 text-[12.5px] leading-relaxed text-ink-soft">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand/70" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <a
        href="mailto:info@quby.si?subject=Quby.si%20Destek"
        className="mt-2 flex items-center gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-brand-soft hover:text-brand-ink"
      >
        <CircleHelp className="h-4 w-4 shrink-0" />
        <Mail className="h-4 w-4 shrink-0" />
        Sorun yaşarsan bize yaz: info@quby.si
      </a>
      <button
        type="button"
        onClick={() => {
          onClose();
          openOnboarding();
        }}
        className="mt-2 flex w-full items-center gap-2 rounded-xl bg-brand-soft px-3.5 py-3 text-left text-[12.5px] font-semibold text-brand-ink transition-colors hover:bg-brand/15"
      >
        <Sparkles className="h-4 w-4 shrink-0" />
        Kullanım turunu tekrar göster (2 dk)
      </button>
    </ModalVisual>
  );
}
