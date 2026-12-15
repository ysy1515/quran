import { useEffect, useRef, useState } from "react";
import { useSearch } from "wouter";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { glueBrackets, hisnChapter, hisnCount, type HisnDhikr } from "@/data/hisn";
import { copyToClipboard } from "@/lib/clipboard";
import { ar } from "@/lib/format";
import { hapticSuccess, hapticTap } from "@/lib/haptics";
import { clearAthkarBookmark, setAthkarBookmark, useAthkarBookmark } from "@/lib/athkarBookmark";
import { recordReviewMoment } from "@/lib/appReview";
import DhikrInfoSheet from "./DhikrInfoSheet";

function CountBadge({ dhikr }: { dhikr: HisnDhikr }) {
  const c = hisnCount(dhikr);
  const label =
    c.kind === "inText"
      ? "العدد في النص"
      : c.times === 1
        ? "مرة واحدة"
        : c.times === 2
          ? "مرتان"
          : `${ar(c.times)} ${c.times <= 10 ? "مرات" : "مرة"}`;
  return <span className="text-sm font-bold px-3 py-1 rounded-full bg-gold/15 text-gold-deep dark:text-gold">{label}</span>;
}

interface CardProps {
  dhikr: HisnDhikr;
  index: number;
  showChapter: boolean;
  bookmarked: boolean;
  onBookmark: (el: HTMLElement) => void;
  onInfo: () => void;
  highlight: boolean;
}

function DhikrCard({ dhikr, index, showChapter, bookmarked, onBookmark, onInfo, highlight }: CardProps) {
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await copyToClipboard(dhikr.text, "تم نسخ الذكر");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <article
      ref={ref}
      className={`card px-5 pt-4 pb-4 relative ${bookmarked ? "ring-2 ring-gold" : ""} ${highlight ? "athkar-flash" : ""}`}
      data-dhikr={dhikr.n}
      data-testid="dhikr-card"
    >
      {bookmarked && (
        <span className="absolute -top-2.5 start-4 text-xs font-bold px-2.5 py-0.5 rounded-full bg-gold text-[#0b2a1f]" data-testid="bookmark-ribbon">
          الفاصل هنا
        </span>
      )}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full grid place-items-center text-sm font-bold bg-primary/10 text-primary dark:bg-gold/15 dark:text-gold">
            {ar(index + 1)}
          </span>
          <CountBadge dhikr={dhikr} />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onInfo}
            className="w-11 h-11 grid place-items-center rounded-full text-primary dark:text-gold active:scale-95"
            aria-label="فضل الذكر ومصدره"
            data-testid="dhikr-info-btn"
          >
            <Icon name="info" size={22} />
          </button>
          <button
            type="button"
            onClick={() => ref.current && onBookmark(ref.current)}
            className={`w-11 h-11 grid place-items-center rounded-full active:scale-95 ${bookmarked ? "text-gold" : "text-muted-foreground"}`}
            aria-label={bookmarked ? "إزالة الفاصل" : "ضع فاصلًا عند هذا الذكر"}
            aria-pressed={bookmarked}
            data-testid="dhikr-bookmark-btn"
          >
            <Icon name={bookmarked ? "bookmark" : "bookmarkPlus"} size={22} filled={bookmarked} />
          </button>
        </div>
      </div>
      <p className="font-quran text-foreground text-right leading-[2.3] text-[1.2rem] whitespace-pre-line" dir="rtl">
        {glueBrackets(dhikr.text)}
      </p>
      <div className="flex items-center justify-between gap-3 mt-3">
        <span className="text-xs text-muted-foreground leading-relaxed">
          {showChapter ? `حصن المسلم · ${hisnChapter(dhikr.chapter)?.title}` : `حصن المسلم · الذكر ${ar(dhikr.n)}`}
        </span>
        <button
          type="button"
          onClick={copy}
          className={`flex-none inline-flex items-center gap-1.5 px-3 min-h-9 rounded-lg text-sm font-bold transition-colors active:scale-95 ${
            copied ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
          }`}
        >
          <Icon name="copy" size={16} />
          {copied ? "تم النسخ" : "نسخ"}
        </button>
      </div>
    </article>
  );
}

interface ListProps {
  /** Bookmark id of this list: a section id or "hisn-<chapter>". */
  listId: string;
  title: string;
  items: HisnDhikr[];
  /** Show each dhikr's chapter (for sections that gather several chapters). */
  showChapter: boolean;
  body: () => HTMLElement | null;
  footer?: string;
}

function topWithin(el: HTMLElement, body: HTMLElement) {
  return el.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
}

/** The dhikr cards of one list, with the info sheet, the athkar bookmark and the "finished" button. */
export default function AthkarList({ listId, title, items, showChapter, body, footer }: ListProps) {
  const bookmark = useAthkarBookmark();
  const search = useSearch();
  const [info, setInfo] = useState<HisnDhikr | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const here = bookmark?.list === listId ? bookmark : null;

  // Opened from «متابعة الأذكار» (?resume) or from a search result (?d=<dhikr>):
  // scroll to that dhikr, and for the bookmark to the saved position inside it.
  useEffect(() => {
    const params = new URLSearchParams(search);
    let n: number | undefined;
    let offset = 0;
    if (params.has("resume") && here) {
      n = items.some((d) => d.n === here.n) ? here.n : items[Math.min(here.index, items.length - 1)]?.n;
      offset = here.offset;
    } else if (params.has("d")) {
      n = Number(params.get("d"));
    }
    if (!n || !items.some((d) => d.n === n)) return;
    // Position again once fonts and layout settle, unless the person has scrolled since.
    let placed: number | null = null;
    let cancelled = false;
    const go = () => {
      const el = document.querySelector<HTMLElement>(`[data-dhikr="${n}"]`);
      const b = body();
      if (cancelled || !el || !b || (placed !== null && Math.abs(b.scrollTop - placed) > 2)) return;
      b.scrollTop = Math.max(0, topWithin(el, b) + offset - 24);
      placed = b.scrollTop;
    };
    const frame = requestAnimationFrame(() => {
      go();
      setFlash(n ?? null);
    });
    const later = setTimeout(go, 350);
    void document.fonts?.ready.then(go);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(later);
    };
    // Run once per opening of the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId, search]);

  const toggleBookmark = (d: HisnDhikr, index: number, el: HTMLElement) => {
    if (here?.n === d.n) {
      clearAthkarBookmark();
      toast.success("أُزيل الفاصل");
      hapticTap();
      return;
    }
    const b = body();
    const offset = b ? Math.max(0, b.scrollTop - topWithin(el, b)) : 0;
    setAthkarBookmark({ list: listId, n: d.n, index, offset });
    toast.success(`وُضع الفاصل في «${title}»`, { description: "تجده في «متابعة الأذكار» أعلى صفحة الأذكار" });
    hapticTap();
  };

  const finish = () => {
    if (here) clearAthkarBookmark();
    setDone(true);
    hapticSuccess();
    recordReviewMoment("athkar");
    toast.success("تقبّل الله منك");
  };

  return (
    <>
      <div className="space-y-3">
        {items.map((d, i) => (
          <DhikrCard
            key={d.n}
            dhikr={d}
            index={i}
            showChapter={showChapter}
            bookmarked={here?.n === d.n}
            onBookmark={(el) => toggleBookmark(d, i, el)}
            onInfo={() => setInfo(d)}
            highlight={flash === d.n}
          />
        ))}
      </div>
      {here && (
        <button type="button" className="btn btn-soft w-full mt-4" onClick={() => (clearAthkarBookmark(), toast.success("أُزيل الفاصل"))} data-testid="remove-bookmark">
          <Icon name="trash" size={18} /> إزالة الفاصل
        </button>
      )}
      <button type="button" className="btn btn-primary w-full mt-3" onClick={finish} disabled={done} data-testid="athkar-finish">
        <Icon name="checkCircle" size={20} /> {done ? "تقبّل الله منك" : "أتممتُ الأذكار"}
      </button>
      {footer && <p className="mt-4 text-center text-xs text-muted-foreground leading-relaxed">{footer}</p>}
      <DhikrInfoSheet dhikr={info} onClose={() => setInfo(null)} />
    </>
  );
}
