/**
 * Simple, explainable charity suggestions for a company, from the "industry" and "values & priorities" it
 * wrote about itself. No external service: words are mapped to a few broad themes (so "climate" matches a
 * charity that talks about "reforestation"), and plain shared words count as well. WAJIBU still makes every
 * introduction; this only tells a company where to look first. It is the stand-in for the future AI matching.
 */

const THEMES: Record<string, string[]> = {
  Environment: ["environment", "environmental", "climate", "forest", "forests", "tree", "trees", "reforestation", "conservation", "sustainability", "sustainable", "carbon", "green", "ecology", "planet", "biodiversity", "wildlife", "renewable", "recycling", "pollution"],
  Education: ["education", "school", "schools", "learning", "teacher", "teachers", "teaching", "literacy", "students", "student", "university", "classroom", "training", "skills", "scholarship"],
  Children: ["children", "child", "kids", "orphan", "orphans", "orphanage", "youth", "young", "family", "families", "childcare"],
  Health: ["health", "healthcare", "medical", "hospital", "clinic", "nutrition", "disease", "medicine", "wellbeing", "mental"],
  Water: ["water", "sanitation", "hygiene", "borehole", "boreholes", "drinking", "wells"],
  "Poverty & welfare": ["poverty", "welfare", "hunger", "shelter", "homeless", "homelessness", "livelihood", "livelihoods", "vulnerable", "relief"],
};

const STOP = new Set(
  "about above after again against also among because been before being below between both but could does doing down during each from further have having here into just more most other over same should some such than that their them then there these they this those through under until very what when where which while will with would your our and are for the not you its who how why can may all any".split(" ")
);

const WORD = new Map<string, string>(); // word -> theme
for (const [theme, words] of Object.entries(THEMES)) for (const w of words) WORD.set(w, theme);

/** Lower-case distinct words of 4+ letters, without filler words. */
export function words(text: string): string[] {
  const out = new Set<string>();
  for (const w of text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^a-z]+/)) {
    if (w.length >= 4 && !STOP.has(w)) out.add(w);
  }
  return [...out];
}

const themesOf = (ws: string[]) => new Set(ws.map((w) => WORD.get(w)).filter((t): t is string => !!t));

export type Candidate = { id: string; text: string; sectorLabels: string[] };
export type Suggestion = { id: string; score: number; because: string[] };

/**
 * Scores one charity against the company's text. A shared theme is worth 3 points, a shared plain word 1.
 * The charity's own sector labels count as part of its text. Returns what matched, so it can be shown.
 */
export function matchOne(companyText: string, charity: Candidate): { score: number; because: string[] } {
  const mine = words(companyText);
  const theirs = words(`${charity.text} ${charity.sectorLabels.join(" ")}`);
  const myThemes = themesOf(mine);
  const sharedThemes = [...themesOf(theirs)].filter((t) => myThemes.has(t));
  // plain words that matter but are not already explained by a shared theme
  const sharedWords = theirs.filter((w) => mine.includes(w) && !(WORD.has(w) && sharedThemes.includes(WORD.get(w)!)));
  return {
    score: sharedThemes.length * 3 + sharedWords.length,
    because: [...sharedThemes.map((t) => t.toLowerCase()), ...sharedWords].slice(0, 4),
  };
}

/** Best matches first (ties keep the caller's order, which is already featured/compliance ranked). */
export function suggest(companyText: string, charities: Candidate[], limit = 3): Suggestion[] {
  if (words(companyText).length === 0) return [];
  return charities
    .map((c, i) => ({ id: c.id, i, ...matchOne(companyText, c) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map(({ id, score, because }) => ({ id, score, because }));
}
