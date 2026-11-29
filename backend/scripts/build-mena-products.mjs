// Turns the Open Food Facts snapshot (data/sources/off-mena-raw.json, from fetch-mena-products.mjs) into
// data/products-mena.csv: each product linked to a Remi catalogue food, with its label nutrition per 100 g.
//   node scripts/build-mena-products.mjs
// Products that match no catalogue food, supplements and alcohol are left out (a scan still finds them live).
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const data = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const raw = JSON.parse(await readFile(join(data, 'sources', 'off-mena-raw.json'), 'utf8'));
const csvRows = text => text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
const foods = new Set(csvRows(await readFile(join(data, 'foods.csv'), 'utf8')).slice(1).map(l => l.split(',')[0].trim()));
const curated = new Set(csvRows(await readFile(join(data, 'products.csv'), 'utf8')).slice(1).map(l => l.split(',')[0].trim()));

// Category rules: tested against ONE Open Food Facts tag at a time (e.g. "en:potato-crisps"), walking from the
// product's most specific tag to its most general, so a broad tag ("en:cereals-and-potatoes") never wins over
// a precise one. null = leave the product out. Name rules apply only when no category matches.
const T = re => new RegExp(`^en:(?:${re})$`);
const TAG_RULES = [
  [T('bodybuilding-supplements|dietary-supplements|protein-powders|beers|wines|alcoholic-beverages|spirits|baby-foods|baby-milks|cereals-for-babies|infant-formulas'), null],
  [T('greek-style-yogurts|greek-yogurts'), 'greek yogurt'], [T('fruit-yogurts|flavoured-yogurts|strawberry-yogurts'), 'fruit yogurt'],
  [T('yogurts|natural-yogurts|plain-yogurts|whole-milk-yogurts'), 'yogurt'], [T('kefirs?'), 'kefir'], [T('labneh|labnehs|strained-yogurts'), 'labneh'],
  [T('buttermilks|fermented-milk-drinks|laban'), 'buttermilk'],
  [T('chocolate-milks|cocoa-milks|flavoured-milks'), 'chocolate milk'], [T('almond-based-drinks|almond-milks'), 'almond milk'],
  [T('oat-based-drinks'), 'oat milk'], [T('soy-based-drinks|soy-milks'), 'soy milk'],
  [T('sweetened-condensed-milks|condensed-milks'), 'condensed milk'], [T('evaporated-milks'), 'evaporated milk'],
  [T('milk-powders|powdered-milks|dried-milks|whole-milk-powders'), 'milk powder'],
  [T('skimmed-milks'), 'skim milk'], [T('semi-skimmed-milks|low-fat-milks'), 'low fat milk'], [T('whole-milks|milks|uht-milks'), 'whole milk'],
  [T('cream-cheeses|spreadable-cream-cheeses'), 'cream cheese'], [T('processed-cheeses|cheese-slices|spreadable-processed-cheeses'), 'processed cheese'],
  [T('cheese-spreads|spreadable-cheeses'), 'cheese spread'], [T('feta(?:-cheeses)?|fetas'), 'feta cheese'], [T('mozzarella(?:-cheeses)?|mozzarellas'), 'mozzarella cheese'],
  [T('cheddars?|cheddar-cheeses'), 'cheddar cheese'], [T('goudas?'), 'gouda cheese'], [T('white-cheeses|brined-cheeses'), 'domiati cheese'], [T('cheeses'), 'processed cheese'],
  [T('peanut-butters'), 'peanut butter'], [T('cocoa-and-hazelnuts-spreads|hazelnut-spreads|chocolate-spreads'), 'chocolate hazelnut spread'],
  [T('butters|salted-butters|unsalted-butters'), 'butter'], [T('ghee|clarified-butters'), 'ghee'],
  [T('tahini|tahinis|sesame-pastes'), 'tahini'], [T('halvas?|halwa|tahini-halva'), 'halva'], [T('hummus|hummuses'), 'hummus'],
  [T('fava-beans|ful-medames|cooked-fava-beans'), 'ful medames'], [T('chickpeas|canned-chickpeas'), 'cooked chickpeas'],
  [T('canned-tunas|tunas|tuna-in-oil|tuna-in-brine'), 'canned tuna'],
  [T('instant-noodles|noodles'), 'instant noodles'], [T('pastas|spaghetti|macaroni|penne|dry-pastas'), 'pasta'], [T('vermicelli|rice-vermicelli'), 'vermicelli'],
  [T('basmati-rices|long-grain-rices'), 'long grain rice'], [T('rices|white-rices|egyptian-rices'), 'white rice'],
  [T('rolled-oats|oat-flakes|oatmeals|porridges'), 'oats'], [T('mueslis|granolas|breakfast-cereals|corn-flakes|cereal-flakes|chocolate-cereals'), 'granola'],
  [T('puffed-rice-cakes|rice-cakes'), 'rice cakes'],
  [T('stuffed-wafers|wafers|sandwich-biscuits|filled-biscuits'), 'sandwich cookies'], [T('oatmeal-biscuits|oat-biscuits'), 'oatmeal cookies'],
  [T('chocolate-chip-cookies'), 'chocolate chip cookies'], [T('biscuits|cookies|petit-beurre|butter-biscuits|digestive-biscuits|chocolate-biscuits|dry-biscuits'), 'butter cookies'],
  [T('crackers|crackers-appetizers|salty-biscuits'), 'crackers'],
  [T('croissants'), 'croissant'], [T('hamburger-buns|burger-buns'), 'hamburger bun'], [T('wholemeal-breads|whole-wheat-breads|brown-breads'), 'whole wheat bread'],
  [T('pita-breads|flatbreads|arabic-breads'), 'pita bread'], [T('sliced-breads|toast-breads|breads|white-breads|sandwich-breads'), 'white bread'],
  [T('corn-chips|tortilla-chips|nachos'), 'tortilla chips'], [T('popcorns?'), 'popcorn'],
  [T('potato-crisps|crisps|potato-chips|potato-crisps-in-sunflower-oil|flavoured-potato-crisps'), 'potato chips'],
  [T('dark-chocolates|bitter-chocolates'), 'dark chocolate'],
  [T('milk-chocolates|chocolate-bars|candy-chocolate-bars|chocolates|chocolate-candies|filled-chocolates'), 'milk chocolate'],
  [T('cocoa-powders|instant-chocolate-powders|unsweetened-cocoa-powders'), 'cocoa powder'],
  [T('hard-candies|bonbons|lollipops|candies|gummies|confectioneries'), 'hard candy'], [T('ice-creams|ice-cream-bars'), 'ice cream'],
  [T('strawberry-jams|jams|marmalades|fruit-jams|apricot-jams'), 'jam'], [T('honeys'), 'honey'], [T('date-syrups'), 'date syrup'],
  [T('molasses|sugarcane-molasses'), 'molasses'], [T('dates|dried-dates'), 'dried dates'],
  [T('tomato-pastes|tomato-concentrates'), 'tomato paste'], [T('ketchups|tomato-ketchups'), 'ketchup'], [T('mayonnaises|light-mayonnaises'), 'mayonnaise'],
  [T('mustards'), 'mustard'], [T('vinegars'), 'vinegar'],
  [T('extra-virgin-olive-oils|olive-oils|virgin-olive-oils'), 'olive oil'], [T('sunflower-oils|vegetable-oils|corn-oils|blended-oils'), 'sunflower oil'],
  [T('white-sugars|sugars|granulated-sugars'), 'white sugar'], [T('salts|table-salts|sea-salts'), 'salt'], [T('wheat-flours|flours'), 'wheat flour'],
  [T('instant-coffees|coffee-mixes'), 'instant coffee'], [T('coffees|ground-coffees'), 'brewed coffee'], [T('iced-teas|ice-teas'), 'iced tea'],
  [T('green-teas'), 'brewed green tea'], [T('teas|black-teas|tea-bags'), 'brewed black tea'],
  [T('orange-juices|orange-nectars'), 'orange juice'], [T('apple-juices'), 'apple juice'], [T('mango-juices|mango-nectars'), 'mango juice'],
  [T('guava-juices|guava-nectars'), 'guava juice'], [T('pomegranate-juices'), 'pomegranate juice'], [T('lemon-juice|lemonades|lemon-juices'), 'lemon juice'],
  [T('pineapple-juices'), 'pineapple juice'], [T('grape-juices'), 'grape juice'], [T('fruit-juices|juices|nectars|fruit-nectars|multifruit-juices'), 'orange juice'],
  [T('colas|diet-colas'), 'cola'], [T('lemon-lime-sodas'), 'lemon-lime soda'], [T('orange-sodas'), 'orange soda'],
  [T('carbonated-waters|sparkling-waters'), 'sparkling water'], [T('coconut-waters'), 'coconut water'],
  [T('waters|mineral-waters|natural-mineral-waters|spring-waters|drinking-water|bottled-waters'), 'water'],
  [T('sodas|soft-drinks|carbonated-drinks'), 'cola'],
  [T('mixed-nuts'), 'mixed nuts'], [T('pistachios'), 'pistachios'], [T('almonds'), 'almonds'], [T('cashew-nuts|cashews'), 'cashews'], [T('peanuts|roasted-peanuts'), 'roasted peanuts'],
];
// Fallback on the product name (English or Arabic) when no category matched. Whole words only.
const W = re => new RegExp(`(?:^|[^\\p{L}])(?:${re})(?:$|[^\\p{L}])`, 'iu');
const NAME_RULES = [
  // Specific foods first: "tuna in water" is tuna, "chocolate milk" is not milk.
  [W('tuna|تونة'), 'canned tuna'], [W('indomie|instant noodles?|اندومي'), 'instant noodles'], [W('chipsy|chips|crisps|شيبسي'), 'potato chips'],
  [W('tahini|طحينة'), 'tahini'], [W('halawa|halva|حلاوة'), 'halva'], [W('molasses|عسل اسود'), 'molasses'], [W('foul|ful|فول'), 'ful medames'],
  [W('pasta|spaghetti|macaroni|مكرونة'), 'pasta'], [W('biscuits?|بسكويت'), 'butter cookies'], [W('wafers?|ويفر'), 'sandwich cookies'],
  [W('juice|nectar|عصير'), 'orange juice'], [W('pepsi|coca[- ]?cola|cola|كولا'), 'cola'], [W('yogh?urt|zabado|زبادي'), 'yogurt'],
  [W('rice|أرز|رز'), 'white rice'], [W('full cream milk|milk|حليب'), 'whole milk'], [W('water|مياه'), 'water'],
];
const pick = (tags, name) => {
  for (const tag of [...tags].reverse()) {
    const rule = TAG_RULES.find(([pattern]) => pattern.test(tag));
    if (rule) return rule;
  }
  return NAME_RULES.find(([pattern]) => pattern.test(name));
};

const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v * 1000) / 1000 : '');
const csv = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
const header = ['barcode', 'name', 'brand', 'food', 'package_size', 'package_unit', 'contains', 'may_contain',
  'label_per', 'label_calories', 'label_protein_g', 'label_carbs_g', 'label_fat_g', 'label_fiber_g', 'label_sugar_g', 'label_sodium_mg', 'label_serving_g', 'name_ar', 'country', 'source_url'];
const rows = []; const unmatched = []; const missingFood = new Set();
for (const p of raw.products) {
  if (curated.has(p.code)) continue;
  const name = (p.product_name_en || p.product_name || '').trim().replace(/\s+/g, ' ');
  const rule = pick(p.categories_tags ?? [], `${name} ${p.product_name_ar ?? ''}`);
  if (!rule || rule[1] === null) { if (!rule) unmatched.push(`${p.code} ${name}`); continue; }
  if (!foods.has(rule[1])) { missingFood.add(rule[1]); continue; }
  const n = p.nutriments ?? {};
  const unit = /ml|l$|cl/i.test(p.product_quantity_unit ?? '') ? 'MILLILITER' : 'GRAM';
  const size = Number(p.product_quantity);
  const per = (p.nutrition_data_per ?? '100g').includes('ml') || unit === 'MILLILITER' ? '100ml' : '100g';
  // Open Food Facts stores sodium in grams per 100 g.
  const sodiumMg = typeof n.sodium_100g === 'number' ? n.sodium_100g * 1000 : '';
  rows.push([p.code, name, (p.brands ?? '').split(',')[0].trim(), rule[1], size > 0 && size < 100000 ? num(size) : 1, size > 0 && size < 100000 ? unit : 'PIECE', '', '',
    per, num(n['energy-kcal_100g']), num(n.proteins_100g), num(n.carbohydrates_100g), num(n.fat_100g), num(n.fiber_100g), num(n.sugars_100g), num(sodiumMg),
    num(Number(p.serving_quantity) || undefined), (/[\u0600-\u06FF]/.test(p.product_name_ar ?? '') ? p.product_name_ar.trim() : ''), p.country, `https://world.openfoodfacts.org/product/${p.code}`]);
}
rows.sort((a, b) => (a[18] === 'egypt' ? 0 : 1) - (b[18] === 'egypt' ? 0 : 1) || a[3].localeCompare(b[3]));
const out = [`# Packaged foods sold in Egypt and the Middle East, from Open Food Facts (ODbL 1.0, https://world.openfoodfacts.org/data), fetched ${raw.fetchedAt.slice(0, 10)}.`,
  '# Label values are per 100 g (or 100 ml) as printed; built by scripts/build-mena-products.mjs. See data/sources/README.md.',
  header.join(','), ...rows.map(r => r.map(csv).join(','))].join('\n') + '\n';
await writeFile(join(data, 'products-mena.csv'), out);
console.log(`${rows.length} products written (${rows.filter(r => r[18] === 'egypt').length} Egypt); ${unmatched.length} unmatched; missing foods: ${[...missingFood].join(', ') || 'none'}`);
if (process.argv.includes('--unmatched')) console.log(unmatched.join('\n'));
