/**
 * Catalog food search text. The TypeScript normalizer and the SQL folding are defined side by side and must agree:
 * for every input, normalizeCatalogSearch(x) equals the SQL fold of normalize_food_alias(x)
 * (checked against Postgres by test/integration/catalog-search.spec.ts).
 *
 * Layer 1 is normalize_food_alias (migration 0005), which also fills FoodAlias.aliasNormalized:
 * NFKC, strip tashkeel (U+064B…U+065F), superscript alef (U+0670) and tatweel (U+0640), fold alef with hamza or
 * madda (U+0623 U+0625 U+0622) to alef (U+0627), lower-case. It is not changed: no migration.
 *
 * Layer 2, on top, folds what the mobile normalizer folds: taa marbuta to heh, alef maqsura and Persian yeh to yeh,
 * alef wasla to alef, Arabic-Indic and Persian digits to 0-9; drops Quranic marks and invisible/bidi characters;
 * then collapses whitespace. Hamza on waw or yeh is kept, as on mobile.
 * Arabic and invisible characters are written as escapes so reviewers can see exactly which ones are folded.
 */

const range = (from: number, to: number): string =>
  Array.from({ length: to - from + 1 }, (_, index) => String.fromCodePoint(from + index)).join('');

// One-to-one folds: FOLD_FROM[i] becomes FOLD_TO[i].
// Taa marbuta (U+0629) to heh (U+0647); alef maqsura (U+0649) and Persian yeh (U+06CC) to yeh (U+064A);
// alef wasla (U+0671) to alef (U+0627); Arabic-Indic (U+0660…U+0669) and Persian (U+06F0…U+06F9) digits to ASCII.
const FOLD_FROM = '\u0629\u0649\u06CC\u0671' + range(0x0660, 0x0669) + range(0x06f0, 0x06f9);
const FOLD_TO = '\u0647\u064A\u064A\u0627' + '0123456789' + '0123456789';
// Removed characters: Quranic annotation marks (U+0610…U+061A, U+06D6…U+06ED), zero-width characters and bidi marks,
// embeddings and isolates (U+200B…U+200F, U+202A…U+202E, U+2066…U+2069), Arabic letter mark (U+061C), BOM (U+FEFF).
const DROP = range(0x0610, 0x061a) + range(0x06d6, 0x06ed) + range(0x200b, 0x200f) + range(0x202a, 0x202e)
  + range(0x2066, 0x2069) + '\u061C\uFEFF';

/**
 * Arguments of Postgres translate(text, from, to). Characters of `from` past the end of `to` are deleted,
 * so the one-to-one folds come first and the dropped characters last.
 */
export const SEARCH_TRANSLATE_FROM = FOLD_FROM + DROP;
export const SEARCH_TRANSLATE_TO = FOLD_TO;
/** Whitespace runs that become one space. The same pattern is used by JavaScript and by Postgres regexp_replace. */
export const SEARCH_WHITESPACE_PATTERN = '[\t\n\v\f\r \u0085\u1680\u2028\u2029]+';
/** Characters that separate words for word-prefix ranking (each becomes a space). */
export const SEARCH_WORD_SEPARATORS = "-/(),&.'";
/** The Arabic definite article (alef + lam): a word carrying it still counts as starting with the searched text. */
export const SEARCH_ARABIC_ARTICLE = '\u0627\u0644';

const tashkeelAndTatweel = /[\u064B-\u065F\u0670\u0640]/gu;
const hamzaAlefs = /[\u0623\u0625\u0622]/gu;
const whitespace = new RegExp(SEARCH_WHITESPACE_PATTERN, 'gu');
const folds = new Map([...FOLD_FROM].map((char, index) => [char, FOLD_TO[index]!]));
const dropped = new Set(DROP);
const separators = new Set(SEARCH_WORD_SEPARATORS);

/** TypeScript twin of the SQL function normalize_food_alias (layer 1). */
export function normalizeFoodAlias(value: string): string {
  return value.normalize('NFKC').replace(tashkeelAndTatweel, '').replace(hamzaAlefs, '\u0627').toLowerCase();
}

/** TypeScript twin of translate(value, SEARCH_TRANSLATE_FROM, SEARCH_TRANSLATE_TO). */
export function translateSearchText(value: string): string {
  let result = '';
  for (const char of value) if (!dropped.has(char)) result += folds.get(char) ?? char;
  return result;
}

/** TypeScript twin of btrim(regexp_replace(value, SEARCH_WHITESPACE_PATTERN, ' ', 'g'), ' '). */
export function collapseSearchSpaces(value: string): string {
  return value.replace(whitespace, ' ').replace(/^ +| +$/gu, '');
}

/** The search key of a query or a catalog name: layer 1, then layer 2. An empty result means "no search". */
export function normalizeCatalogSearch(value: string): string {
  return collapseSearchSpaces(translateSearchText(normalizeFoodAlias(value)));
}

/** The query's words for word-prefix ranking: word separators become spaces. */
export function catalogSearchWords(needle: string): string {
  return collapseSearchSpaces([...needle].map(char => (separators.has(char) ? ' ' : char)).join(''));
}

/** Escapes LIKE wildcards (% and _) and the escape character itself (the default LIKE escape, a backslash). */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/gu, match => `\\${match}`);
}
