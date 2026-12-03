import { hisnChapter, hisnDhikr, type HisnDhikr } from "./hisn";

// The athkar sections shown on the الأذكار tab. Every item is a reference to one
// dhikr of Hisn al-Muslim (src/data/hisn), so a dhikr has one text, one count and
// one source note wherever it appears, and no section repeats a dhikr.

export interface AthkarCategory {
  id: string;
  title: string;
  icon: string;
  description: string;
  /** Hisn al-Muslim dhikr numbers, in the order shown. */
  items: HisnDhikr[];
  /** Where the items come from in the book, shown under the list. */
  basis: string;
  comingSoon?: boolean;
}

const chapterItems = (id: number) => hisnChapter(id)!.items;
const numbers = (ns: number[]) => ns.map(hisnDhikr);

// Chapter 27 is one chapter for morning and evening. Items the book marks
// "(إذا أصبح)" are left out of the evening list, and "(إذا أمسى)" out of the morning list.
const MORNING_ONLY = new Set([93, 94, 95]);
const EVENING_ONLY = new Set([97]);

export const ATHKAR_CATEGORIES: AthkarCategory[] = [
  {
    id: "morning",
    title: "أذكار الصباح",
    icon: "🌅",
    description: "تُقال بعد صلاة الفجر حتى الضحى",
    items: chapterItems(27).filter((d) => !EVENING_ONLY.has(d.n)),
    basis: "حصن المسلم، باب أذكار الصباح والمساء، دون ما خصّه الكتاب بالمساء",
  },
  {
    id: "evening",
    title: "أذكار المساء",
    icon: "🌆",
    description: "تُقال بعد صلاة العصر حتى المغرب",
    items: chapterItems(27).filter((d) => !MORNING_ONLY.has(d.n)),
    basis: "حصن المسلم، باب أذكار الصباح والمساء، دون ما خصّه الكتاب بالصباح",
  },
  {
    id: "sleep",
    title: "أذكار النوم",
    icon: "🌙",
    description: "تُقال عند النوم",
    items: chapterItems(28),
    basis: "حصن المسلم، باب أذكار النوم",
  },
  {
    id: "post-prayer",
    title: "الأذكار بعد السلام من الصلاة",
    icon: "🤲",
    description: "تُقال عقب كل صلاة مكتوبة",
    items: chapterItems(25),
    basis: "حصن المسلم، باب الأذكار بعد السلام من الصلاة",
  },
  {
    id: "istighfar",
    title: "الاستغفار",
    icon: "🌿",
    description: "طلب المغفرة من الله تعالى",
    items: numbers([79, 96, 196, 248, 249, 250, 251, 252, 253]),
    basis: "حصن المسلم: باب الاستغفار والتوبة، وسيد الاستغفار والاستغفار من أذكار الصباح والمساء، وكفارة المجلس",
  },
  {
    id: "praise",
    title: "الثناء على الله تعالى",
    icon: "✨",
    description: "تسبيح وتحميد وتكبير الله عز وجل",
    items: [...chapterItems(130), ...chapterItems(131)],
    basis: "حصن المسلم: باب فضل التسبيح والتحميد والتهليل والتكبير، وباب كيف كان النبي ﷺ يسبح",
  },
  {
    id: "salah-nabi",
    title: "الصلاة على النبي ﷺ",
    icon: "☀️",
    description: "الصلاة والسلام على سيدنا محمد ﷺ",
    items: numbers([53, 54, 98, 219, 220, 221, 222, 223]),
    basis: "حصن المسلم: الصلاة على النبي بعد التشهد، ومن أذكار الصباح والمساء، وباب فضل الصلاة على النبي ﷺ",
  },
  {
    id: "istiazah",
    title: "الاستعاذات",
    icon: "🛡️",
    description: "الاستعاذة بالله من الشرور",
    items: numbers([97, 138, 146, 216, 247]),
    basis: "حصن المسلم: من أذكار المساء، والوسوسة في الصلاة، وما يعوذ به الأولاد، ونزول المنزل، ورد كيد مردة الشياطين",
  },
  {
    id: "quran-khatm",
    title: "دعاء ختم القرآن",
    icon: "📖",
    description: "الدعاء عند ختم القرآن الكريم",
    items: [],
    basis: "",
    comingSoon: true,
  },
  {
    id: "ruqyah",
    title: "الرقية الشرعية",
    icon: "💚",
    description: "العلاج بالقرآن الكريم والأذكار",
    items: [],
    basis: "",
    comingSoon: true,
  },
  {
    id: "suaalat",
    title: "السؤالات",
    icon: "🌸",
    description: "الأدعية والمسألة من الله تعالى",
    items: [],
    basis: "",
    comingSoon: true,
  },
];

export function athkarCategory(id: string): AthkarCategory | undefined {
  return ATHKAR_CATEGORIES.find((c) => c.id === id);
}
