import { useRef } from "react";
import { Link, useParams } from "wouter";
import { HISN_CHAPTERS, hisnChapter } from "@/data/hisn";
import Screen from "@/components/shell/Screen";
import AthkarList from "@/components/athkar/AthkarList";
import { Icon } from "@/components/icons/Icon";
import { ar } from "@/lib/format";
import NotFound from "./not-found";

export default function HisnChapter() {
  const { chapter } = useParams<{ chapter: string }>();
  const body = useRef<HTMLElement | null>(null);
  const id = Number(chapter);
  const c = Number.isInteger(id) ? hisnChapter(id) : undefined;
  if (!c) return <NotFound />;
  const pos = HISN_CHAPTERS.indexOf(c);
  const prev = HISN_CHAPTERS[pos - 1];
  const next = HISN_CHAPTERS[pos + 1];

  return (
    <Screen title={c.title} subtitle={`حصن المسلم · الباب ${ar(c.id)} من ${ar(HISN_CHAPTERS.length)}`} back="/athkar/hisn" bodyRef={(el) => (body.current = el)}>
      <div className="screen__inner px-4 pt-4 pb-10 page-enter" key={c.id}>
        <AthkarList listId={`hisn-${c.id}`} title={c.title} items={c.items} showChapter={false} body={() => body.current} />
        <nav className="grid grid-cols-2 gap-3 mt-6" aria-label="التنقل بين الأبواب">
          {prev ? (
            <Link href={`/athkar/hisn/${prev.id}`} className="btn btn-soft text-sm" data-testid="hisn-prev">
              <Icon name="chevronStart" size={18} /> الباب السابق
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/athkar/hisn/${next.id}`} className="btn btn-soft text-sm" data-testid="hisn-next">
              الباب التالي <Icon name="chevronEnd" size={18} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </Screen>
  );
}
