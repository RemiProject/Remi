/**
 * Text matching for the in-app list searches (Kitchen, Home, Cookbook, Planner, shopping list).
 * Callers pass every name an item has (English and Arabic), so a search matches in either language
 * whatever the app language; the screen still shows the name in the current language.
 * Arabic and invisible characters are written as escapes so reviewers can see exactly which ones are folded.
 */

// Arabic tashkeel and Quranic annotation marks, superscript alef (U+0670) and tatweel (U+0640).
const arabicMarks = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/gu;
// Zero-width characters, bidi marks, embeddings and isolates (the app wraps numbers in U+2066…U+2069),
// the Arabic letter mark (U+061C) and the byte order mark (U+FEFF).
const invisible = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF]/gu;
// Latin combining accents left after NFD (é → e + U+0301).
const latinAccents = /[\u0300-\u036F]/gu;
// Alef with hamza above (U+0623), hamza below (U+0625), madda (U+0622) and wasla (U+0671).
const alefForms = /[\u0623\u0625\u0622\u0671]/gu;
const ALEF = '\u0627';
const TAA_MARBUTA = /\u0629/gu;
const HEH = '\u0647';
// Alef maqsura (U+0649) and Persian yeh (U+06CC).
const yehForms = /[\u0649\u06CC]/gu;
const YEH = '\u064A';
// Arabic-Indic (U+0660…U+0669) and Persian (U+06F0…U+06F9) digits.
const arabicIndicDigits = /[\u0660-\u0669]/gu;
const persianDigits = /[\u06F0-\u06F9]/gu;
// The Arabic definite article (alef + lam), which a word may carry before the searched text.
const ARTICLE = '\u0627\u0644';
const nonWord = /[^\p{L}\p{N}]+/gu;

/**
 * Folds the spelling differences people type: case, Latin accents, Arabic diacritics and tatweel,
 * alef forms (أ إ آ ٱ → ا), taa marbuta (ة → ه), alef maqsura and Persian yeh (ى ی → ي),
 * Arabic-Indic and Persian digits (→ 0-9), invisible marks and repeated whitespace.
 * Hamza on waw or yeh (ؤ ئ) is kept: folding it merges unrelated words.
 */
export function normalizeSearchText(value: string): string {
  return value.normalize('NFKC')
    .replace(invisible, '')
    .replace(arabicMarks, '')
    .replace(alefForms, ALEF)
    .replace(TAA_MARBUTA, HEH)
    .replace(yehForms, YEH)
    .replace(arabicIndicDigits, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(persianDigits, digit => String(digit.charCodeAt(0) - 0x06f0))
    .normalize('NFD').replace(latinAccents, '').normalize('NFC')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Match quality, best first. */
export const SearchRank = { exact: 0, prefix: 1, wordPrefix: 2, contains: 3 } as const;
export type SearchRankValue = (typeof SearchRank)[keyof typeof SearchRank];

type Names = readonly (string | null | undefined)[];

function rankNormalized(names: Names, needle: string): SearchRankValue | null {
  const words = needle.replace(nonWord, ' ').trim();
  let best: SearchRankValue | null = null;
  for (const name of names) {
    const text = name ? normalizeSearchText(name) : '';
    if (!text) continue;
    // A word starts after a space or punctuation; an Arabic word may also carry the article ال.
    const spaced = ` ${text.replace(nonWord, ' ')}`;
    const rank = text === needle ? SearchRank.exact
      : text.startsWith(needle) ? SearchRank.prefix
      : words && (spaced.includes(` ${words}`) || spaced.includes(` ${ARTICLE}${words}`)) ? SearchRank.wordPrefix
      : text.includes(needle) ? SearchRank.contains
      : null;
    if (rank !== null && (best === null || rank < best)) best = rank;
    if (best === SearchRank.exact) break;
  }
  return best;
}

/** Best rank of the query against any of the names, or null when none matches. An empty query matches everything. */
export function searchRank(names: Names, query: string): SearchRankValue | null {
  const needle = normalizeSearchText(query);
  return needle ? rankNormalized(names, needle) : SearchRank.exact;
}

export function matchesSearch(names: Names, query: string): boolean {
  return searchRank(names, query) !== null;
}

/** Keeps the matching items, best rank first; equal ranks (and an empty query) keep the given order. */
export function rankBySearch<T>(items: readonly T[], query: string, names: (item: T) => Names): T[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [...items];
  return items
    .map((item, index) => ({ item, index, rank: rankNormalized(names(item), needle) }))
    .filter((entry): entry is { item: T; index: number; rank: SearchRankValue } => entry.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(entry => entry.item);
}
