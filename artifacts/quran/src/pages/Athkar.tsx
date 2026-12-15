import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ATHKAR_CATEGORIES } from "@/data/athkar";
import { HISN_CHAPTERS, hisnChapter, searchHisn } from "@/data/hisn";
import { athkarListHref, clearAthkarBookmark, useAthkarBookmark } from "@/lib/athkarBookmark";
import Screen from "@/components/shell/Screen";
import FeatureArt, { type FeatureArtName } from "@/components/art/FeatureArt";
import { Icon } from "@/components/icons/Icon";
import { ListSection, ListRow } from "@/components/kit/List";
import { useDhikrState } from "@/lib/dhikr";
import { ar } from "@/lib/format";

interface Tile {
  id: string;
  href: string;
  title: string;
  hint?: string;
  art: FeatureArtName;
  tone: 1 | 2 | 3 | 4 | 5;
  wide?: boolean;
}

// Layout follows the reference: two wide tiles, then a two-column grid.
// Categories marked "coming soon" in the data have no content yet, so they get
// no tile (an empty tile would be a dead control).
// `short` is the tile label where the full category title is too long for a tile.
const LAYOUT: { id: string; art: FeatureArtName; tone: Tile["tone"]; wide?: boolean; short?: string }[] = [
  { id: "morning", art: "morning", tone: 1, wide: true },
  { id: "evening", art: "evening", tone: 2, wide: true },
  { id: "post-prayer", art: "post-prayer", tone: 3, short: "بعد الصلاة" },
  { id: "sleep", art: "sleep", tone: 4 },
  { id: "istighfar", art: "istighfar", tone: 2 },
  { id: "praise", art: "praise", tone: 5 },
  { id: "salah-nabi", art: "salah-nabi", tone: 1 },
  { id: "istiazah", art: "istiazah", tone: 3 },
];

function TileCard({ tile }: { tile: Tile }) {
  return (
    <Link
      href={tile.href}
      className={`tile tile--t${tile.tone} ${tile.wide ? "tile--wide" : ""}`}
      data-testid={`tile-${tile.id}`}
    >
      <span className="tile__art">
        <FeatureArt name={tile.art} size={tile.wide ? 104 : 84} />
      </span>
      <span className="tile__title">{tile.title}</span>
      {tile.hint && <span className="tile__hint">{tile.hint}</span>}
    </Link>
  );
}

export default function Athkar() {
  const dhikr = useDhikrState();
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState("");

  const tiles: Tile[] = useMemo(() => {
    const byId = new Map(ATHKAR_CATEGORIES.map((c) => [c.id, c]));
    const list: Tile[] = [];
    for (const l of LAYOUT) {
      const c = byId.get(l.id);
      if (!c || c.comingSoon || c.items.length === 0) continue;
      list.push({ id: c.id, href: `/athkar/${c.id}`, title: l.short ?? c.title, art: l.art, tone: l.tone, wide: l.wide });
    }
    // Hisn al-Muslim: the whole book, after the existing sections.
    list.push({
      id: "hisn",
      href: "/athkar/hisn",
      title: "حصن المسلم",
      hint: `${ar(HISN_CHAPTERS.length)} بابًا من أذكار الكتاب والسنة`,
      art: "quran",
      tone: 3,
      wide: true,
    });
    list.push({
      id: "tasbeeh",
      href: "/dhikr",
      title: "عداد التسبيح",
      hint: dhikr.count > 0 ? `${ar(dhikr.count)} من ${ar(dhikr.target)}` : "سبحة إلكترونية",
      art: "tasbeeh",
      tone: 5,
      wide: true,
    });
    return list;
  }, [dhikr.count, dhikr.target]);

  const q = search.trim();
  const results = useMemo(() => {
    if (!q) return [];
    return ATHKAR_CATEGORIES.filter(
      (c) => !c.comingSoon && (c.title.includes(q) || c.description?.includes(q) || c.items.some((i) => i.text.includes(q))),
    );
  }, [q]);
  const hisnResults = useMemo(() => (q ? searchHisn(q) : []), [q]);
  const bookmark = useAthkarBookmark();
  const bookmarkTitle = bookmark
    ? /^hisn-(\d+)$/.test(bookmark.list)
      ? hisnChapter(Number(bookmark.list.slice(5)))?.title
      : ATHKAR_CATEGORIES.find((c) => c.id === bookmark.list)?.title
    : undefined;

  return (
    <Screen
      title="الأذكار"
      endActions={[
        {
          label: searching ? "إغلاق البحث" : "ابحث في الأذكار",
          icon: <Icon name={searching ? "x" : "search"} size={24} />,
          onClick: () => {
            setSearching((v) => !v);
            setSearch("");
          },
          testId: "athkar-search-toggle",
        },
      ]}
      headerExtra={
        searching ? (
          <div className="relative z-[1] px-3 pb-3">
            <input
              autoFocus
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في الأذكار..."
              aria-label="ابحث في الأذكار"
              className="w-full rounded-xl bg-card text-foreground px-4 py-2.5 text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold"
              dir="rtl"
            />
          </div>
        ) : undefined
      }
    >
      <div className="screen__inner pb-8">
        {q ? (
          results.length || hisnResults.length ? (
            <>
              {results.length > 0 && (
                <ListSection title={`${ar(results.length)} قسم`}>
                  {results.map((c) => (
                    <ListRow key={c.id} href={`/athkar/${c.id}`} label={c.title} hint={c.description} value={ar(c.items.length)} />
                  ))}
                </ListSection>
              )}
              {hisnResults.length > 0 && (
                <ListSection title={`حصن المسلم: ${ar(hisnResults.length)} باب`}>
                  {hisnResults.slice(0, 30).map((r) => (
                    <ListRow
                      key={r.chapter.id}
                      href={r.matches.length ? `/athkar/hisn/${r.chapter.id}?d=${r.matches[0].n}` : `/athkar/hisn/${r.chapter.id}`}
                      label={r.chapter.title}
                      value={r.matches.length ? `${ar(r.matches.length)} ذكر` : undefined}
                    />
                  ))}
                </ListSection>
              )}
            </>
          ) : (
            <p className="text-center text-muted-foreground px-6 py-16">لا توجد نتائج للبحث عن «{q}»</p>
          )
        ) : (
          <div className="grid grid-cols-2 gap-2.5 p-2.5 page-enter" data-testid="athkar-grid">
            {tiles.slice(0, 2).map((t) => (
              <TileCard key={t.id} tile={t} />
            ))}
            {bookmark && bookmarkTitle && (
              <div className="col-span-2 card flex items-center gap-2 ps-4 pe-2 py-2" data-testid="athkar-continue">
                <Link href={`${athkarListHref(bookmark.list)}?resume=1`} className="flex-1 min-w-0 flex items-center gap-3 py-1.5" data-testid="athkar-continue-link">
                  <span className="w-10 h-10 rounded-full grid place-items-center bg-gold/15 text-gold-deep dark:text-gold flex-none" aria-hidden="true">
                    <Icon name="bookmark" size={20} filled />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-foreground">متابعة الأذكار</span>
                    <span className="block text-sm text-muted-foreground truncate">{bookmarkTitle}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  className="w-11 h-11 grid place-items-center rounded-full text-muted-foreground active:scale-95"
                  onClick={clearAthkarBookmark}
                  aria-label="إزالة فاصل الأذكار"
                  data-testid="athkar-continue-remove"
                >
                  <Icon name="x" size={20} />
                </button>
              </div>
            )}
            {tiles.slice(2).map((t) => (
              <TileCard key={t.id} tile={t} />
            ))}
          </div>
        )}
        <p className="mx-4 mt-4 text-center text-xs text-muted-foreground leading-relaxed">
          نصوص الأذكار من كتاب «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني. اضغط ⓘ بجانب أي ذكر لمعرفة فضله ومصدره
        </p>
      </div>
    </Screen>
  );
}
