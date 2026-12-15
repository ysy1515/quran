import Sheet from "@/components/kit/Sheet";
import { glueBrackets, hisnChapter, type HisnDhikr } from "@/data/hisn";
import { NOT_REVIEWED_TEXT, NO_VIRTUE_TEXT, VIRTUES_SOURCE, dhikrInfo, virtueReviewed, type Evidence } from "@/data/hisn/virtues";
import { ar } from "@/lib/format";

function EvidenceList({ items }: { items: Evidence[] }) {
  return (
    <ul className="mt-2 space-y-1.5" data-testid="dhikr-evidence">
      {items.map((e, i) => (
        <li key={i} className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-bold text-foreground">{e.book}</span>
          {" — "}
          {/^\d+$/.test(e.ref) ? `رقم ${ar(Number(e.ref))}` : `الصفحة أو الرقم: ${e.ref}`}
          {" — "}
          <span>
            الحكم: {e.grade} <span className="whitespace-nowrap">(المحدث: {e.by})</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Quote({ children }: { children: string }) {
  return (
    <blockquote className="font-quran text-[1.05rem] leading-[2.1] text-foreground border-s-4 border-gold/70 ps-3 my-2">
      «{children}»
    </blockquote>
  );
}

/** «فضل الذكر ومصدره»: the established virtue with its evidence, or the plain statement that none was found. */
export default function DhikrInfoSheet({ dhikr, onClose }: { dhikr: HisnDhikr | null; onClose: () => void }) {
  const info = dhikr ? dhikrInfo(dhikr.n) : {};
  const chapter = dhikr ? hisnChapter(dhikr.chapter) : undefined;
  return (
    <Sheet open={!!dhikr} onClose={onClose} title="فضل الذكر ومصدره">
      {dhikr && (
        <div className="space-y-5 pb-3 text-start" data-testid="dhikr-info">
          <section>
            <h3 className="text-sm font-bold text-gold-deep dark:text-gold">الفضل</h3>
            {info.virtues?.length ? (
              info.virtues.map((v, i) => (
                <div key={i} className="mt-1" data-testid="dhikr-virtue">
                  {v.text ? (
                    <Quote>{v.text}</Quote>
                  ) : v.quoteDhikr ? (
                    <>
                      <p className="text-sm text-muted-foreground mt-1">الفضل في الحديث نفسه كما ورد في الكتاب:</p>
                      <Quote>{glueBrackets(dhikr.text)}</Quote>
                    </>
                  ) : null}
                  {v.scope && <p className="text-sm text-muted-foreground leading-relaxed">{v.scope}</p>}
                  <EvidenceList items={v.evidence} />
                </div>
              ))
            ) : (
              <>
                {virtueReviewed(dhikr.n) ? (
                  <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground" data-testid="dhikr-no-virtue">
                    {NO_VIRTUE_TEXT}.
                  </p>
                ) : (
                  <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground" data-testid="dhikr-not-reviewed">
                    {NOT_REVIEWED_TEXT}.
                  </p>
                )}
                {info.unestablished && (
                  <div className="mt-3 rounded-xl bg-muted/60 p-3" data-testid="dhikr-unestablished">
                    <p className="text-sm font-bold text-foreground">ورد في فضله حديث لم يثبت عندنا:</p>
                    <Quote>{info.unestablished.text}</Quote>
                    {info.unestablished.note && <p className="text-sm text-muted-foreground leading-relaxed">{info.unestablished.note}</p>}
                    <EvidenceList items={info.unestablished.evidence} />
                  </div>
                )}
              </>
            )}
            {info.note && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{info.note}</p>}
          </section>

          <section>
            <h3 className="text-sm font-bold text-gold-deep dark:text-gold">مصدر الذكر</h3>
            <p className="mt-1 text-sm leading-relaxed text-foreground">
              كتاب «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني، باب «{chapter?.title}» (الباب {ar(dhikr.chapter)}، الذكر رقم {ar(dhikr.n)}).
            </p>
            {info.sources?.length ? (
              <>
                <p className="mt-2 text-sm text-muted-foreground">تخريج لفظ الذكر:</p>
                <EvidenceList items={info.sources} />
              </>
            ) : null}
          </section>

          <p className="text-xs leading-relaxed text-muted-foreground">
            الأحاديث والأحكام منقولة من {VIRTUES_SOURCE} مع نسبة كل حكم إلى قائله. لا نذكر فضلًا لم نجد له دليلًا خاصًا.
          </p>
        </div>
      )}
    </Sheet>
  );
}
