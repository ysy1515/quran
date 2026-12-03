import { useMemo, useState } from "react";
import Screen from "@/components/shell/Screen";
import { ListSection, ListRow } from "@/components/kit/List";
import { HISN_CHAPTERS, searchHisn } from "@/data/hisn";
import { ar } from "@/lib/format";

const TOTAL_ADHKAR = HISN_CHAPTERS.reduce((n, c) => n + c.items.length, 0);

function snippet(text: string, max = 110) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

/** حصن المسلم: every chapter in the book's order, with search in titles and texts. */
export default function HisnIndex() {
  const [q, setQ] = useState("");
  const query = q.trim();
  const results = useMemo(() => (query ? searchHisn(query) : []), [query]);
  const matchCount = results.reduce((n, r) => n + r.matches.length, 0);

  return (
    <Screen
      title="حصن المسلم"
      subtitle={`${ar(HISN_CHAPTERS.length)} بابًا · ${ar(TOTAL_ADHKAR)} ذكرًا`}
      back="/athkar"
      headerExtra={
        <div className="relative z-[1] px-3 pb-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في عناوين الأبواب ونصوص الأذكار..."
            aria-label="ابحث في حصن المسلم"
            className="w-full rounded-xl bg-card text-foreground px-4 py-2.5 text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold"
            dir="rtl"
            data-testid="hisn-search"
          />
        </div>
      }
    >
      <div className="screen__inner pb-8">
        {query ? (
          results.length ? (
            <div data-testid="hisn-results">
              <p className="px-5 pt-3 text-sm text-muted-foreground">
                {ar(results.length)} باب · {ar(matchCount)} ذكر مطابق
              </p>
              {results.map((r) => (
                <ListSection key={r.chapter.id} title={`${ar(r.chapter.id)}. ${r.chapter.title}`}>
                  {r.matches.length ? (
                    r.matches.map((d) => (
                      <ListRow key={d.n} href={`/athkar/hisn/${r.chapter.id}?d=${d.n}`} label={<span className="font-quran leading-loose">{snippet(d.text)}</span>} />
                    ))
                  ) : (
                    <ListRow href={`/athkar/hisn/${r.chapter.id}`} label="افتح الباب" value={`${ar(r.chapter.items.length)} ذكر`} />
                  )}
                </ListSection>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground px-6 py-16">لا توجد نتائج للبحث عن «{query}»</p>
          )
        ) : (
          <>
            <ListSection title="أبواب الكتاب">
              {HISN_CHAPTERS.map((c) => (
                <ListRow
                  key={c.id}
                  href={`/athkar/hisn/${c.id}`}
                  label={`${ar(c.id)}. ${c.title}`}
                  value={ar(c.items.length)}
                  testId={`hisn-chapter-${c.id}`}
                />
              ))}
            </ListSection>
            <p className="mx-4 mt-4 text-center text-xs text-muted-foreground leading-relaxed">
              «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني رحمه الله. النصوص كما نشرها موقع الكتاب hisnmuslim.com، ومتاحة دون إنترنت.
            </p>
          </>
        )}
      </div>
    </Screen>
  );
}
