import type { InventoryReadItem } from './backend-inventory-read-model';

/** The places food is kept, in the order the kitchen scene shows them. */
export const PLACES = ['fridge', 'freezer', 'pantry', 'counter', 'other'] as const;
export type Place = (typeof PLACES)[number];
export const isPlace = (value: unknown): value is Place => PLACES.includes(value as Place);

const PLACE_OF: Record<string, Place> = { FRIDGE: 'fridge', FREEZER: 'freezer', PANTRY: 'pantry', COUNTER: 'counter', OTHER: 'other' };
export const placeOf = (item: Pick<InventoryReadItem, 'backendStorageLocation'>): Place => PLACE_OF[item.backendStorageLocation] ?? 'other';
export const storageOf = (place: Place) => place.toUpperCase() as 'FRIDGE' | 'FREEZER' | 'PANTRY' | 'COUNTER' | 'OTHER';

/** Shelf sprites: one per food type, drawn to look like the real thing; the category sprites are the fallback. */
export type Sprite = 'carrot' | 'apple' | 'milk' | 'eggs' | 'steak' | 'drumstick' | 'fish' | 'bread' | 'can' | 'cupcake' | 'bottle' | 'spice' | 'sauce' | 'oil' | 'nuts' | 'jar'
  | 'leafy' | 'tomato' | 'onion' | 'garlic' | 'potato' | 'pepper' | 'cucumber' | 'eggplant' | 'broccoli' | 'corn' | 'mushroom' | 'peas' | 'avocado' | 'pumpkin' | 'herbs'
  | 'banana' | 'lemon' | 'orange' | 'strawberry' | 'grapes' | 'cherry' | 'watermelon' | 'dates' | 'pineapple' | 'peach'
  | 'cheese' | 'butter' | 'yogurt' | 'icecream' | 'mince' | 'shrimp' | 'pasta' | 'rice' | 'flour' | 'oats' | 'flatbread' | 'croissant' | 'beans'
  | 'honey' | 'chocolate' | 'jam' | 'cookie' | 'cake' | 'doughnut' | 'sugar' | 'coffee' | 'tea' | 'soda' | 'water' | 'salt' | 'tofu';
const SPRITE_OF: Record<string, Sprite> = {
  Vegetables: 'carrot', Fruits: 'apple', Dairy: 'milk', Eggs: 'eggs', Meat: 'steak', Poultry: 'drumstick', 'Fish & Seafood': 'fish',
  Grains: 'bread', Legumes: 'beans', Soy: 'tofu', Sweets: 'cupcake', Beverages: 'bottle', 'Spices, Herbs & Seasonings': 'spice',
  'Condiments, Sauces & Baking Aids': 'sauce', 'Oils & Fats': 'oil', 'Tree Nuts': 'nuts', Peanuts: 'nuts', Seeds: 'nuts', Sesame: 'nuts',
};
/**
 * Catalogue names (English, lower case) to the sprite that looks like them. First match wins, so the order matters:
 * "peanut butter" is a jar before "butter" is butter, "orange juice" is a bottle before "orange" is an orange.
 */
const NAME_SPRITES: readonly (readonly [RegExp, Sprite])[] = [
  [/(?<!in )\boil\b|tallow|shortening|margarine/, 'oil'],
  [/canned|baked beans|refried/, 'can'],
  [/flour(?! tortilla)|semolina|cornmeal|starch|arrowroot|polenta|baking (powder|soda)|\bbran\b|breadcrumbs|panko|pancake mix|yeast|cream of tartar|gelatin/, 'flour'],
  [/\bhoney\b|syrup|molasses(?! cookies)/, 'honey'],
  [/peanut butter|almond butter|hazelnut spread|\bjam\b|marmalade|dates paste|tahini|dulce de leche|apple sauce|hummus|pesto|fruit jelly/, 'jam'],
  [/ice cream|popsicle|frozen yogurt/, 'icecream'],
  [/^(dark |milk |white )?chocolate$|cocoa powder|caramels|hard candy|halva|brittle|sesame candy/, 'chocolate'],
  [/cookie|wafers|crackers|rice cakes|rusk|pretzels|potato chips|tortilla chips/, 'cookie'],
  [/doughnut|^(?!english).*muffin/, 'doughnut'],
  [/cake|brownie|baklava|basbousa|kunafa$|apple pie|pudding/, 'cake'],
  [/\bsugar\b(?! apple)|marshmallow/, 'sugar'],
  [/sauce|ketchup|mustard(?! greens)|mayonnaise|dressing|salsa|relish|gravy|vinegar|stock cube|horseradish|tomato paste/, 'sauce'],
  [/coffee|espresso/, 'coffee'],
  [/\btea\b|chamomile|hibiscus|sahlab/, 'tea'],
  [/\bcola\b|\bsoda\b|soft drink|ginger ale|tonic/, 'soda'],
  [/juice|lemonade|drink/, 'bottle'],
  [/^(sparkling |coconut )?water$/, 'water'],
  [/extract|blossom water|rose water/, 'bottle'],
  [/cheese|mozzarella|ricotta|parmesan|labneh|\bmish\b|kishk/, 'cheese'],
  [/yogurt|sour cream|kefir/, 'yogurt'],
  [/milk|\bcream\b|whey|half and half/, 'milk'],
  [/\bbutter\b(?! beans)|ghee/, 'butter'],
  [/pasta|spaghetti|macaroni|noodle|vermicelli|couscous|kunafa dough|phyllo/, 'pasta'],
  [/\brice\b|quinoa|bulgur|freekeh|barley|millet|buckwheat|farro|sorghum|spelt|amaranth|wild rice|tapioca/, 'rice'],
  [/\boats?\b|oatmeal|granola|wheat germ|popcorn|cereal|wheat grain|corn kernels/, 'oats'],
  [/pita|tortilla|baladi|feteer|puff pastry/, 'flatbread'],
  [/croissant/, 'croissant'],
  [/(?<!sweet)bread(?!fruit)|toast|bagel|\bbun\b|rolls|muffin|croutons/, 'bread'],
  [/green peas|frozen peas|^peas$|snow peas|green beans|wax beans|okra/, 'peas'],
  [/beans|lentil|chickpea|split peas|black eyed peas|\bdal\b|lupini|falafel|taameya|ful medames|edamame/, 'beans'],
  [/tofu|tempeh|miso/, 'tofu'],
  [/shrimp|prawn|crayfish|lobster|crab|scallop|mussel|clam|\boyster\b(?! mushroom)|squid|octopus|cuttlefish/, 'shrimp'],
  [/mince|ground (beef|lamb|turkey)/, 'mince'],
  [/egg(?!plant)|omelette/, 'eggs'],
  [/seeds?\b|\bnuts?\b|almond|cashew|pistachio|walnut|pecan|hazelnut|chestnut|peanut/, 'nuts'],
  [/pineapple/, 'pineapple'],
  [/banana|plantain/, 'banana'],
  [/lemon|\blime\b/, 'lemon'],
  [/orange|mandarin|clementine|tangerine|grapefruit|pomelo/, 'orange'],
  [/strawberr|raspberr|blackberr|mulberr/, 'strawberry'],
  [/grape(?! leaves)|blueberr|cranberr|currant|elderberr|gooseberr|raisin/, 'grapes'],
  [/cherr/, 'cherry'],
  [/melon|cantaloupe/, 'watermelon'],
  [/\bdates?\b/, 'dates'],
  [/peach|apricot|mango|nectarine|\bplum\b|prune|persimmon|papaya/, 'peach'],
  [/apple|\bpear\b|quince/, 'apple'],
  [/tomato/, 'tomato'],
  [/onion|shallot|leek/, 'onion'],
  [/garlic/, 'garlic'],
  [/potato|\byam\b|taro|fries|parsnip|turnip|rutabaga|jerusalem artichoke/, 'potato'],
  [/pepper|jalapeno|pimento|chili/, 'pepper'],
  [/cucumber|zucchini|pickle/, 'cucumber'],
  [/eggplant/, 'eggplant'],
  [/broccoli|cauliflower|brussels/, 'broccoli'],
  [/\bcorn\b/, 'corn'],
  [/mushroom/, 'mushroom'],
  [/avocado/, 'avocado'],
  [/pumpkin|squash/, 'pumpkin'],
  [/parsley|coriander|\bmint\b|basil|\bdill\b|thyme|rosemary|chives|watercress|purslane/, 'herbs'],
  [/lettuce|spinach|kale|arugula|cabbage|chard|greens|molokhia|endive|radicchio|grape leaves|sauerkraut|celery|sprouts/, 'leafy'],
  [/carrot|beet|radish/, 'carrot'],
  [/mackerel|tuna|salmon|sardine|herring|cod\b|tilapia|bass|bream|trout|fish/, 'fish'],
];
const SPICES = 'Spices, Herbs & Seasonings';
export function spriteOf(item: Pick<InventoryReadItem, 'category' | 'name'>): Sprite {
  const name = item.name.toLowerCase();
  // Spices are jars whatever their name says (black pepper, onion powder); salt gets its shaker.
  if (item.category === SPICES) return /salt/.test(name) ? 'salt' : 'spice';
  const match = NAME_SPRITES.find(([pattern]) => pattern.test(name));
  // shortcut: food with neither a matching name nor a category shows as a jar.
  return match?.[1] ?? (item.category ? SPRITE_OF[item.category] : undefined) ?? 'jar';
}

/** Zones inside each place, like a real one; a food goes to the first zone that lists its category, else the place's last zone. */
export type Zone = { key: string; kind: 'shelf' | 'drawer' | 'door'; categories: readonly string[] };
const MEAT = ['Meat', 'Poultry', 'Fish & Seafood'];
export const ZONES: Record<Place, readonly Zone[]> = {
  fridge: [
    { key: 'top', kind: 'shelf', categories: ['Dairy', 'Sweets'] },
    { key: 'middle', kind: 'shelf', categories: [...MEAT, 'Legumes', 'Soy', 'Grains'] },
    { key: 'crisper', kind: 'drawer', categories: ['Vegetables', 'Fruits'] },
    { key: 'door', kind: 'door', categories: ['Eggs', 'Condiments, Sauces & Baking Aids', 'Beverages', 'Oils & Fats'] },
  ],
  freezer: [
    { key: 'meat', kind: 'drawer', categories: MEAT },
    { key: 'shelf', kind: 'shelf', categories: [] },
  ],
  pantry: [
    { key: 'top', kind: 'shelf', categories: ['Spices, Herbs & Seasonings', 'Condiments, Sauces & Baking Aids', 'Oils & Fats'] },
    { key: 'middle', kind: 'shelf', categories: ['Grains', 'Legumes', 'Soy', 'Tree Nuts', 'Peanuts', 'Seeds', 'Sesame'] },
    { key: 'bottom', kind: 'shelf', categories: [] },
  ],
  counter: [
    { key: 'bowl', kind: 'drawer', categories: ['Fruits', 'Vegetables'] },
    { key: 'board', kind: 'shelf', categories: [] },
  ],
  other: [{ key: 'shelf', kind: 'shelf', categories: [] }],
};

export function zoneOf(place: Place, item: Pick<InventoryReadItem, 'category'>): string {
  const zones = ZONES[place];
  return (zones.find(zone => item.category && zone.categories.includes(item.category)) ?? zones[zones.length - 1]).key;
}

/** How soon to use it: expired, soon (0–3 days), fine, or no date. */
export type Freshness = 'expired' | 'soon' | 'fine' | 'unknown';
export const freshness = (days: number | null): Freshness => days === null ? 'unknown' : days < 0 ? 'expired' : days <= 3 ? 'soon' : 'fine';

type Days = (item: InventoryReadItem) => number | null;
/** Soonest first, so the food to use sits at the front of each shelf; undated food goes last. */
const byUrgency = (days: Days) => (a: InventoryReadItem, b: InventoryReadItem) => (days(a) ?? Infinity) - (days(b) ?? Infinity) || a.name.localeCompare(b.name);

export function placeSummary(items: readonly InventoryReadItem[], days: Days) {
  const summary = Object.fromEntries(PLACES.map(place => [place, { count: 0, soon: 0, expired: 0, items: [] as InventoryReadItem[] }])) as Record<Place, { count: number; soon: number; expired: number; items: InventoryReadItem[] }>;
  for (const item of items) {
    if (!(Number(item.quantity) > 0)) continue;
    const entry = summary[placeOf(item)];
    const state = freshness(days(item));
    entry.count++; entry.items.push(item);
    if (state === 'soon') entry.soon++; else if (state === 'expired') entry.expired++;
  }
  // A place counts foods, not batches: three receipts of bananas are one food (one stack) on the shelf.
  for (const entry of Object.values(summary)) {
    entry.items.sort(byUrgency(days));
    const piles = stacks(entry.items);
    entry.count = piles.length;
    entry.soon = piles.filter(pile => freshness(days(pile.item)) === 'soon').length;
    entry.expired = piles.filter(pile => freshness(days(pile.item)) === 'expired').length;
  }
  return summary;
}

/**
 * Several batches of one food in one place (bananas from two receipts) show as one stack, like an item stack in a game
 * inventory. The first batch (soonest to use, when the list is sorted) stands for the stack; `total` sums the batches when
 * they share a unit.
 */
export type Stack = { item: InventoryReadItem; items: InventoryReadItem[]; total: number | null };
export function stacks(items: readonly InventoryReadItem[]): Stack[] {
  const byFood = new Map<string, Stack>();
  for (const item of items) {
    const key = `${item.foodId}:${item.backendStorageLocation}`;
    const pile = byFood.get(key);
    if (pile) pile.items.push(item); else byFood.set(key, { item, items: [item], total: null });
  }
  for (const pile of byFood.values()) pile.total = new Set(pile.items.map(item => item.backendUnit)).size === 1 ? pile.items.reduce((sum, item) => sum + Number(item.quantity), 0) : null;
  return [...byFood.values()];
}
/** The number in a stack's corner: the piece count for counted food (5 bananas), otherwise the batches when there are several (x2). */
export const stackBadge = (pile: Stack): string | null =>
  pile.item.backendUnit === 'PIECE' && pile.total !== null ? (pile.total > 1 ? String(Math.round(pile.total)) : null) : pile.items.length > 1 ? `x${pile.items.length}` : null;

/** The place's zones in order, each with its food, soonest first. Empty zones stay so the shelves keep their shape. */
export function shelves(place: Place, items: readonly InventoryReadItem[], days: Days) {
  const inPlace = items.filter(item => placeOf(item) === place && Number(item.quantity) > 0).sort(byUrgency(days));
  return ZONES[place].map(zone => ({ ...zone, items: inPlace.filter(item => zoneOf(place, item) === zone.key) }));
}

/** Food to use first across the kitchen (expired or within 3 days), soonest first. */
export const toUseFirst = (items: readonly InventoryReadItem[], days: Days) =>
  items.filter(item => Number(item.quantity) > 0 && ['soon', 'expired'].includes(freshness(days(item)))).sort(byUrgency(days));
