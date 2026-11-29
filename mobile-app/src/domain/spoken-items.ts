import { normalizeText, type ReceiptItem, type ReceiptParse, type ReceiptUnit } from './receipt-parser';

// Turns what someone said ("two tomatoes, a litre of milk and some basil", «كيلو طماطم و٢ لتر لبن») into the
// same item shape a receipt produces, so the receipt review, catalogue matching and kitchen add all apply.

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  dozen: 12, half: 0.5, quarter: 0.25, couple: 2,
  'واحد': 1, 'واحدة': 1, 'اتنين': 2, 'اثنين': 2, 'اثنان': 2, 'إثنين': 2, 'تلاتة': 3, 'ثلاثة': 3, 'ثلاث': 3, 'تلات': 3,
  'اربعة': 4, 'أربعة': 4, 'اربع': 4, 'أربع': 4, 'خمسة': 5, 'خمس': 5, 'ستة': 6, 'ست': 6, 'سبعة': 7, 'سبع': 7,
  'تمانية': 8, 'ثمانية': 8, 'تسعة': 9, 'تسع': 9, 'عشرة': 10, 'عشر': 10, 'نص': 0.5, 'نصف': 0.5, 'ربع': 0.25, 'دستة': 12,
};
const UNIT_WORDS: [RegExp, ReceiptUnit | 'COUNT'][] = [
  [/^(kg|kgs|kilo|kilos|kilogram|kilograms|كيلو|كيلوجرام|كيلوغرام|كجم)$/, 'KILOGRAM'],
  [/^(g|gm|gr|gram|grams|gramme|grammes|جرام|غرام|جم)$/, 'GRAM'],
  [/^(l|liter|liters|litre|litres|لتر|لترات)$/, 'LITER'],
  [/^(ml|milliliter|milliliters|millilitre|millilitres|مل|ملي)$/, 'MILLILITER'],
  // Packs and pieces are counted; their size is unknown, so the person enters the amount if the food needs one.
  [/^(piece|pieces|pc|pcs|pack|packs|packet|packets|bottle|bottles|can|cans|box|boxes|bag|bags|carton|cartons|jar|jars|tub|tubs|loaf|loaves|bunch|bunches|حبة|حبات|علبة|علب|كيس|اكياس|أكياس|زجاجة|ازازة|إزازة|قزازة|كرتونة|برطمان|رغيف|ربطة|حزمة)$/, 'COUNT'],
];
// Words that carry no food: verbs and fillers at the start of a phrase, "of" between an amount and a food.
const FILLER = /^(i|i've|ive|we|just|also|and|then|plus|add|added|bought|buy|got|get|had|have|ate|eat|drank|drink|some|of|a few|few|اشتريت|جبت|أكلت|اكلت|شربت|ضيف|أضف|اضف|كمان|شوية|شويه|حوالي|من)$/;

const round = (n: number) => Math.round(n * 1000) / 1000;
const asNumber = (word: string): number | null => {
  if (/^\d+(?:\.\d+)?$/.test(word)) return Number(word);
  if (/^\d+\/\d+$/.test(word)) { const [a, b] = word.split('/').map(Number); return b ? a / b : null; }
  return NUMBER_WORDS[word] ?? null;
};
const unitOf = (word: string) => UNIT_WORDS.find(([pattern]) => pattern.test(word))?.[1] ?? null;

/** Splits a spoken list into phrases: commas, "and", "&", "plus", "then", Arabic «و» and «،». */
export function splitSpokenList(text: string): string[] {
  return normalizeText(text).toLowerCase()
    // A full stop ends a phrase, except inside a number ("1.5l").
    .replace(/(?<!\d)\.+|\.+(?!\d)|[!?؟;:]+/g, ',')
    // Arabic «و» ("and") is written joined to the next word: «وطماطم».
    .replace(/(^|\s)و(?=[؀-ۿ\d])/g, '$1, ')
    .split(/,|،|\band\b|&|\bplus\b|\bthen\b|\balso\b/)
    .map(part => part.trim()).filter(Boolean);
}

/** One spoken phrase ("two litres of milk") as an item, or null when no food word is left. */
export function readSpokenItem(phrase: string): ReceiptItem | null {
  const words = phrase.split(/\s+/).filter(Boolean);
  let count = 1, counted = false, size: ReceiptItem['size'] = null, weighed = false;
  let i = 0;
  while (i < words.length && FILLER.test(words[i]!)) i++;
  // Glued forms: "2kg", "500g", "1.5l".
  const glued = words[i]?.match(/^(\d+(?:\.\d+)?)([a-z؀-ۿ]+)$/);
  if (glued && unitOf(glued[2]!)) words.splice(i, 1, glued[1]!, glued[2]!);
  let amount = i < words.length ? asNumber(words[i]!) : null;
  if (amount !== null) { i++; if (words[i] === 'and' && words[i + 1] === 'a' && words[i + 2] === 'half') { amount += 0.5; i += 3; } }
  // "half a kilo", "a couple of", "a dozen eggs".
  while (i < words.length && /^(a|an|of)$/.test(words[i]!)) i++;
  if (i < words.length && asNumber(words[i]!) !== null && !unitOf(words[i]!)) { amount = (amount ?? 1) * asNumber(words[i]!)!; i++; }
  const unit = i < words.length ? unitOf(words[i]!) : null;
  // «كيلو طماطم» and "kilo of rice": a bare unit means one of it.
  if (unit && amount === null) amount = 1;
  if (unit) i++;
  while (i < words.length && FILLER.test(words[i]!)) i++;
  const name = words.slice(i).filter(word => !FILLER.test(word)).join(' ').trim();
  if (!name || /^\d+$/.test(name)) return null;
  if (unit && unit !== 'COUNT') { size = { amount: round(amount ?? 1), unit }; weighed = true; }
  else if (amount !== null) { count = round(amount); counted = true; }
  return { raw: phrase, name, count, counted, size, weighed, unitPrice: null, total: null, discount: 0, department: null };
}

/** What someone said, as a receipt-shaped parse for the review screen. */
export function parseSpokenItems(text: string): ReceiptParse {
  const items = splitSpokenList(text).map(readSpokenItem).filter((item): item is ReceiptItem => item !== null);
  return { store: null, date: null, items, ignored: [], subtotal: null, total: null, check: { status: 'unknown', itemsSum: 0, printed: null } };
}
