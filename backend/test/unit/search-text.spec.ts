import { describe, expect, it } from 'vitest';
import {
  SEARCH_TRANSLATE_FROM, SEARCH_TRANSLATE_TO, catalogSearchWords, collapseSearchSpaces, escapeLikePattern,
  normalizeCatalogSearch, normalizeFoodAlias, translateSearchText,
} from '@/modules/catalog/domain/search-text.js';
import { normalizeSearchText as mobileNormalize } from '../../../mobile-app/src/utils/search-text.js';

// Arabic and invisible characters are written as escapes so the expected folding is visible.
describe('catalog search text', () => {
  it('normalizeFoodAlias matches the SQL normalize_food_alias steps (NFKC, tashkeel, tatweel, hamza alefs, lower case)', () => {
    expect(normalizeFoodAlias('\u0623\u064F\u0631\u0632')).toBe('\u0627\u0631\u0632');
    expect(normalizeFoodAlias('\u0625\u0640\u0640\u0631')).toBe('\u0627\u0631');
    expect(normalizeFoodAlias('\u0622 Rice')).toBe('\u0627 rice');
    // Layer 1 leaves taa marbuta, alef maqsura and Arabic-Indic digits alone: that is layer 2.
    expect(normalizeFoodAlias('\u0629\u0649\u0667')).toBe('\u0629\u0649\u0667');
  });

  it('normalizeCatalogSearch adds the mobile folds on top of layer 1', () => {
    for (const [input, output] of [
      ['\u0642\u0647\u0648\u0629', '\u0642\u0647\u0648\u0647'],
      ['\u0645\u0633\u062A\u0634\u0641\u0649', '\u0645\u0633\u062A\u0634\u0641\u064A'],
      ['\u0634\u0627\u06CC', '\u0634\u0627\u064A'],
      ['\u0671\u0644\u0644\u0647', '\u0627\u0644\u0644\u0647'],
      ['\u0667 \u0623\u0628', '7 \u0627\u0628'],
      ['\u06F1\u06F2\u06F3', '123'],
      ['\u2066\u0637\u0645\u0627\u0637\u0645\u2069\u200F', '\u0637\u0645\u0627\u0637\u0645'],
      ['\u0628\u06D6\u0628\u0610', '\u0628\u0628'],
      ['\uFEB7\uFE8E\uFEF1', '\u0634\u0627\u064A'],
      ['  Rice\t\nFLOUR  ', 'rice flour'],
      ['\uFEFF  ', ''],
    ]) expect(normalizeCatalogSearch(input), input).toBe(output);
    // Hamza on waw or yeh is a different letter, as on mobile.
    expect(normalizeCatalogSearch('\u0645\u0624\u0643\u062F')).toBe('\u0645\u0624\u0643\u062F');
  });

  it('translate arguments follow Postgres translate: one-to-one folds first, deleted characters last', () => {
    expect(SEARCH_TRANSLATE_FROM.length).toBeGreaterThan(SEARCH_TRANSLATE_TO.length);
    expect(new Set(SEARCH_TRANSLATE_FROM).size).toBe(SEARCH_TRANSLATE_FROM.length);
    // Folding the "from" list yields exactly the "to" list: the paired characters map, the rest disappear.
    expect(translateSearchText(SEARCH_TRANSLATE_FROM)).toBe(SEARCH_TRANSLATE_TO);
    expect(collapseSearchSpaces(' a \t\r\n b ')).toBe('a b');
  });

  it('escapes LIKE wildcards and the escape character, and splits words on separators', () => {
    expect(escapeLikePattern('50%_off\\')).toBe('50\\%\\_off\\\\');
    expect(escapeLikePattern('rice')).toBe('rice');
    expect(catalogSearchWords('mac-and-cheese (large)')).toBe('mac and cheese large');
    expect(catalogSearchWords("-/(),&.'")).toBe('');
  });

  it('agrees with the mobile normalizer on Arabic letters, marks, digits and invisible characters', () => {
    const inputs: string[] = [];
    for (let code = 0x0600; code <= 0x06ff; code++) inputs.push(`\u0628${String.fromCodePoint(code)}\u0628`);
    for (const code of [0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202e, 0x2066, 0x2069, 0x061c, 0xfeff]) inputs.push(`a${String.fromCodePoint(code)}b`);
    inputs.push('\u0623\u0631\u0632 \u0628\u0633\u0645\u062A\u064A', 'Tomato  Paste', '\uFEB7\uFE8E\uFEF1');
    const differences = inputs.filter(input => normalizeCatalogSearch(input) !== mobileNormalize(input));
    expect(differences.map(input => [...input].map(char => char.codePointAt(0)!.toString(16)).join(' '))).toEqual([]);
  });
});
