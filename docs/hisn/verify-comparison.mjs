// Recompute the per-row hashes of the bundled Hisn al-Muslim text and compare them
// with docs/hisn/hisn-comparison.csv (official hashes captured from
// https://www.hisnmuslim.com/api/ar/{chapter}.json on 2026-12-03).
// Usage: node docs/hisn/verify-comparison.mjs
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const book = JSON.parse(readFileSync(new URL("../../artifacts/quran/src/data/hisn/hisn-al-muslim.json", import.meta.url)));
const csv = readFileSync(new URL("./hisn-comparison.csv", import.meta.url), "utf8").trim().split("\n").slice(1);
const official = new Map(csv.map((l) => { const [c, n, r, , h] = l.split(","); return [`${c}|${n}`, { r: +r, h }]; }));
let ok = 0, bad = 0;
for (const ch of book.chapters) for (const [n, text, repeat] of ch.items) {
  const h = createHash("sha256").update(text).digest("hex").slice(0, 16);
  const o = official.get(`${ch.id}|${n}`);
  if (o && o.h === h && o.r === repeat) ok++; else { bad++; console.log("MISMATCH", ch.id, n); }
}
console.log(`${ok} match, ${bad} differ, ${official.size} official rows`);
process.exit(bad || ok !== official.size ? 1 : 0);
