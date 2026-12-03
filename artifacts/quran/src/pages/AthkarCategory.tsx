import { useRef } from "react";
import { useParams } from "wouter";
import { athkarCategory } from "@/data/athkar";
import Screen from "@/components/shell/Screen";
import AthkarList from "@/components/athkar/AthkarList";
import NotFound from "./not-found";

export default function AthkarCategory() {
  const { id } = useParams<{ id: string }>();
  const body = useRef<HTMLElement | null>(null);
  const category = athkarCategory(id);
  if (!category) return <NotFound />;

  return (
    <Screen title={category.title} subtitle={category.description} back="/athkar" bodyRef={(el) => (body.current = el)}>
      <div className="screen__inner px-4 pt-4 pb-10 page-enter">
        {category.comingSoon || category.items.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">سيتم إضافة المحتوى قريباً بإذن الله</p>
        ) : (
          <AthkarList
            listId={category.id}
            title={category.title}
            items={category.items}
            showChapter={!["morning", "evening", "sleep", "post-prayer"].includes(category.id)}
            body={() => body.current}
            footer={`المصدر: ${category.basis}.`}
          />
        )}
      </div>
    </Screen>
  );
}
