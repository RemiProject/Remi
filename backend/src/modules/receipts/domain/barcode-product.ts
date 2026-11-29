/** What a packaged product's label says, per 100 g (or 100 ml). Missing values are omitted, never 0. */
export interface ProductLabel {
  per: '100g' | '100ml';
  calories?: number; proteinG?: number; carbsG?: number; fatG?: number; fiberG?: number; sugarG?: number; sodiumMg?: number;
  servingG?: number; nameAr?: string; source?: string; sourceUrl?: string;
}

/** A product found outside the curated catalogue, as cached in "ProductLookup".payload. */
export interface ExternalProduct {
  name: string; nameAr: string | null; brand: string | null;
  packageSize: string | null; packageUnit: 'GRAM' | 'MILLILITER' | null;
  label: ProductLabel | null;
  /** Names to try against the catalogue, best first: the product name, its generic name, then its categories. */
  matchNames: string[];
}

export const BARCODE = /^\d{8,14}$/;

const round = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value * 1000) / 1000 : undefined);

/**
 * Reads an Open Food Facts v2 product response (https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/).
 * Returns null when the product is unknown or has no usable name.
 */
export function readOpenFoodFactsProduct(body: unknown, barcode: string): ExternalProduct | null {
  const response = body as { status?: number; product?: Record<string, unknown> } | null;
  const p = response?.status === 1 ? response.product : undefined;
  if (!p) return null;
  const text = (key: string) => (typeof p[key] === 'string' ? (p[key] as string).trim().replace(/\s+/g, ' ') : '');
  const name = text('product_name_en') || text('product_name');
  if (!name) return null;
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const unit = /^(ml|cl|l)$/i.test(text('product_quantity_unit')) ? 'MILLILITER' : text('product_quantity_unit') ? 'GRAM' : null;
  const size = Number(p.product_quantity);
  const label: ProductLabel = { per: unit === 'MILLILITER' || text('nutrition_data_per').includes('ml') ? '100ml' : '100g' };
  const values: [keyof ProductLabel, unknown][] = [
    ['calories', n['energy-kcal_100g']], ['proteinG', n.proteins_100g], ['carbsG', n.carbohydrates_100g], ['fatG', n.fat_100g],
    ['fiberG', n.fiber_100g], ['sugarG', n.sugars_100g],
    // Open Food Facts stores sodium in grams per 100 g.
    ['sodiumMg', typeof n.sodium_100g === 'number' ? n.sodium_100g * 1000 : undefined],
    ['servingG', Number(p.serving_quantity) || undefined],
  ];
  for (const [key, value] of values) { const v = round(value); if (v !== undefined) (label as unknown as Record<string, number>)[key] = v; }
  // Open Food Facts' Arabic name field sometimes holds Latin text; keep it only when it is Arabic.
  const nameAr = /[\u0600-\u06FF]/.test(text('product_name_ar')) ? text('product_name_ar') : null;
  if (nameAr) label.nameAr = nameAr;
  label.source = 'Open Food Facts (ODbL)';
  label.sourceUrl = `https://world.openfoodfacts.org/product/${barcode}`;
  // Category tags go from general to specific; the most specific are the most useful match names.
  const categories = (Array.isArray(p.categories_tags) ? p.categories_tags as string[] : [])
    .filter(tag => tag.startsWith('en:')).map(tag => tag.slice(3).replace(/-/g, ' ')).reverse().slice(0, 3);
  const brand = text('brands').split(',')[0]?.trim() || null;
  // "Vitrac Nectar Fruits 1L" matches the catalogue better as "nectar fruits": no brand, no size.
  const plain = name.replace(new RegExp(brand ? brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '$^', 'ig'), '')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|l|cl|g|gm|gr|kg|oz|x)\b/gi, '').replace(/\s+/g, ' ').trim();
  return {
    name, nameAr, brand,
    packageSize: size > 0 && size < 100000 && unit ? String(Math.round(size * 1000) / 1000) : null,
    packageUnit: size > 0 && size < 100000 ? unit as ExternalProduct['packageUnit'] : null,
    label: label.calories === undefined ? null : label,
    matchNames: [...new Set([name, plain, text('generic_name_en') || text('generic_name'), ...categories].filter(Boolean))].slice(0, 6),
  };
}
