import { describe, expect, it, vi } from 'vitest';
import { readOpenFoodFactsProduct } from '@/modules/receipts/domain/barcode-product.js';
import { BarcodeService } from '@/modules/receipts/application/barcode.service.js';

const juhayna = {
  status: 1,
  product: {
    product_name: 'Juhayna Full Cream Milk', product_name_ar: 'جهينة لبن كامل الدسم', brands: 'Juhayna,Juhayna Food Industries',
    product_quantity: '1000', product_quantity_unit: 'ml', serving_quantity: '200',
    categories_tags: ['en:dairies', 'en:milks', 'en:whole-milks'],
    nutriments: { 'energy-kcal_100g': 62, proteins_100g: 3.1, carbohydrates_100g: 4.7, fat_100g: 3.4, sugars_100g: 4.7, sodium_100g: 0.044 },
  },
};

describe('readOpenFoodFactsProduct', () => {
  it('reads the label per 100 ml, converts sodium to mg and leaves out what the label does not give', () => {
    const product = readOpenFoodFactsProduct(juhayna, '6223000419175')!;
    expect(product).toMatchObject({ name: 'Juhayna Full Cream Milk', nameAr: 'جهينة لبن كامل الدسم', brand: 'Juhayna', packageSize: '1000', packageUnit: 'MILLILITER' });
    expect(product.label).toMatchObject({ per: '100ml', calories: 62, proteinG: 3.1, carbsG: 4.7, fatG: 3.4, sugarG: 4.7, sodiumMg: 44, servingG: 200, source: 'Open Food Facts (ODbL)' });
    expect(product.label).not.toHaveProperty('fiberG');
    // The most specific category comes first after the names, for catalogue matching.
    expect(product.matchNames).toEqual(['Juhayna Full Cream Milk', 'Full Cream Milk', 'whole milks', 'milks', 'dairies']);
  });

  it('drops a Latin "Arabic" name, and strips brand and size for matching', () => {
    const product = readOpenFoodFactsProduct({ status: 1, product: { product_name: 'Vitrac Nectar Fruits 1L', product_name_ar: 'Vitrac nectar', brands: 'Vitrac' } }, '6221024240195')!;
    expect(product.nameAr).toBeNull();
    expect(product.matchNames).toEqual(['Vitrac Nectar Fruits 1L', 'Nectar Fruits']);
  });

  it('returns null for an unknown product or one without a name', () => {
    expect(readOpenFoodFactsProduct({ status: 0 }, '12345678')).toBeNull();
    expect(readOpenFoodFactsProduct({ status: 1, product: { product_name: '  ' } }, '12345678')).toBeNull();
  });

  it('keeps the product but no label when energy is missing', () => {
    const product = readOpenFoodFactsProduct({ status: 1, product: { product_name: 'Baladi bread', nutriments: { proteins_100g: 9 } } }, '12345678')!;
    expect(product.label).toBeNull();
    expect(product.packageUnit).toBeNull();
  });
});

describe('BarcodeService', () => {
  const match = (query: string) => ({ query, confidence: 'HIGH', food: { foodId: 'f-milk', name: 'whole milk' }, alternatives: [], inKitchen: [] });
  function service({ curated = [] as unknown[], cached = [] as unknown[] } = {}) {
    const writes: unknown[] = [];
    let call = 0;
    const tx = {
      $queryRaw: vi.fn(async () => (call++ === 0 ? curated : cached)),
      $executeRaw: vi.fn(async (...args: unknown[]) => { writes.push(args); return 1; }),
    };
    const transactions = { run: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) };
    const receipts = { match: vi.fn(async (_h: string, _u: string, names: string[]) => names.map(match)) };
    const s = new BarcodeService(transactions as never, receipts as never);
    s.fetchOpenFoodFacts = vi.fn(async () => juhayna);
    return { s, receipts, writes };
  }

  it('answers from the curated catalogue without calling Open Food Facts', async () => {
    const { s, receipts } = service({ curated: [{ name: 'Juhayna milk', brand: 'Juhayna', packageSize: '1000', packageUnit: 'MILLILITER', foodName: 'whole milk', label: { per: '100ml', calories: 62, nameAr: 'جهينة' } }] });
    const result = await s.lookup('h', 'u', '6223000419175');
    expect(result).toMatchObject({ source: 'REMI', name: 'Juhayna milk', nameAr: 'جهينة', match: { food: { foodId: 'f-milk' } } });
    expect(receipts.match).toHaveBeenCalledWith('h', 'u', ['whole milk']);
    expect(s.fetchOpenFoodFacts).not.toHaveBeenCalled();
  });

  it('falls back to Open Food Facts, caches the answer and matches it to a catalogue food', async () => {
    const { s, writes } = service();
    const result = await s.lookup('h', 'u', '6223000419175');
    expect(result).toMatchObject({ source: 'OPEN_FOOD_FACTS', name: 'Juhayna Full Cream Milk', label: { calories: 62 }, match: { confidence: 'HIGH' } });
    expect(writes).toHaveLength(1);
  });

  it('serves a cached miss without calling Open Food Facts again', async () => {
    const { s } = service({ cached: [{ found: false, payload: null, fetchedAt: new Date() }] });
    expect(await s.lookup('h', 'u', '12345678')).toBeNull();
    expect(s.fetchOpenFoodFacts).not.toHaveBeenCalled();
  });

  it('says clearly when the product database cannot be reached, and rejects malformed barcodes', async () => {
    const { s } = service();
    s.fetchOpenFoodFacts = vi.fn(async () => { throw new Error('timeout'); });
    await expect(s.lookup('h', 'u', '6223000419175')).rejects.toMatchObject({ code: 'BARCODE_LOOKUP_UNAVAILABLE', status: 503 });
    await expect(s.lookup('h', 'u', '12ab')).rejects.toMatchObject({ code: 'INVALID_BARCODE' });
  });
});
