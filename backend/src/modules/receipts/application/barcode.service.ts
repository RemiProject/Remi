import { Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { BARCODE, readOpenFoodFactsProduct, type ExternalProduct, type ProductLabel } from '@/modules/receipts/domain/barcode-product.js';
import type { BarcodeProductType } from '@/modules/receipts/presentation/receipt.types.js';
import { ReceiptMatchConfidence } from '@/modules/receipts/presentation/receipt.types.js';
import { ReceiptService } from './receipt.service.js';

// Open Food Facts asks every client to identify itself (https://support.openfoodfacts.org, "conditions to use the API").
const USER_AGENT = 'Remi/3.0 (Remi kitchen app; https://world.openfoodfacts.org/data)';
const FIELDS = 'product_name,product_name_en,product_name_ar,generic_name,generic_name_en,brands,product_quantity,product_quantity_unit,serving_quantity,nutrition_data_per,nutriments,categories_tags';
/** A cached miss is retried after this long, in case the product has since been added to Open Food Facts. */
const MISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type CuratedRow = { name: string; brand: string | null; packageSize: string; packageUnit: string; foodName: string; label: ProductLabel | null };
type LookupRow = { found: boolean; payload: ExternalProduct | null; fetchedAt: Date };

/**
 * "What is this barcode?" The curated catalogue first (data/products*.csv), then Open Food Facts, cached in
 * "ProductLookup" so each unknown code is fetched once. The answer always carries a catalogue food match, so the
 * product can go to the kitchen or the food log like any receipt line.
 */
@Injectable()
export class BarcodeService {
  /** Replaceable in tests; the network call to Open Food Facts. */
  fetchOpenFoodFacts: (barcode: string) => Promise<unknown> = defaultFetch;
  constructor(private readonly transactions: TransactionRunner, private readonly receipts: ReceiptService) {}

  async lookup(householdId: string, userId: string, barcode: string): Promise<BarcodeProductType | null> {
    if (!BARCODE.test(barcode)) throw new DomainError('INVALID_BARCODE', 'A barcode is 8 to 14 digits.', 422);
    const curated = await this.transactions.run(tx => tx.$queryRaw<CuratedRow[]>`
      SELECT p."name", p."brand", p."packageSize"::text AS "packageSize", p."packageUnit"::text AS "packageUnit", f."name" AS "foodName", p."label"
      FROM "Product" p JOIN "Food" f ON f."id" = p."foodId"
      WHERE p."barcode" = ${barcode} AND p."archivedAt" IS NULL AND f."archivedAt" IS NULL`, { householdId, userId, readOnly: true });
    if (curated[0]) {
      const row = curated[0];
      // The linked food's own name matches it exactly, which also brings its stock, storage and alternatives.
      const [match] = await this.receipts.match(householdId, userId, [row.foodName]);
      return { barcode, source: 'REMI', name: row.name, nameAr: row.label?.nameAr ?? null, brand: row.brand,
        packageSize: row.packageSize, packageUnit: row.packageUnit, label: row.label, match: match! };
    }
    const external = await this.external(householdId, userId, barcode);
    if (!external) return null;
    // Try each name until one matches the catalogue; an unsure first answer is better than none (the person confirms).
    const matches = await this.receipts.match(householdId, userId, external.matchNames);
    const match = matches.find(m => m.confidence === ReceiptMatchConfidence.HIGH) ?? matches.find(m => m.confidence === ReceiptMatchConfidence.MEDIUM) ?? matches[0]!;
    return { barcode, source: 'OPEN_FOOD_FACTS', name: external.name, nameAr: external.nameAr, brand: external.brand,
      packageSize: external.packageSize, packageUnit: external.packageUnit, label: external.label, match };
  }

  private async external(householdId: string, userId: string, barcode: string): Promise<ExternalProduct | null> {
    const [cached] = await this.transactions.run(tx => tx.$queryRaw<LookupRow[]>`
      SELECT "found", "payload", "fetchedAt" FROM "ProductLookup" WHERE "barcode" = ${barcode}`, { householdId, userId, readOnly: true });
    if (cached && (cached.found || Date.now() - cached.fetchedAt.getTime() < MISS_TTL_MS)) return cached.found ? cached.payload : null;
    let body: unknown;
    try { body = await this.fetchOpenFoodFacts(barcode); }
    catch { throw new DomainError('BARCODE_LOOKUP_UNAVAILABLE', 'The product database could not be reached. Try again.', 503); }
    const product = readOpenFoodFactsProduct(body, barcode);
    await this.transactions.run(tx => tx.$executeRaw`
      INSERT INTO "ProductLookup" ("barcode", "found", "payload", "fetchedAt") VALUES (${barcode}, ${product !== null}, ${product ? JSON.stringify(product) : null}::jsonb, now())
      ON CONFLICT ("barcode") DO UPDATE SET "found" = EXCLUDED."found", "payload" = EXCLUDED."payload", "fetchedAt" = now()`, { householdId, userId });
    return product;
  }
}

async function defaultFetch(barcode: string): Promise<unknown> {
  const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=${FIELDS}`,
    { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(5000) });
  // 404 is an answer ("unknown product"), not a failure.
  if (response.status === 404) return { status: 0 };
  if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);
  return response.json();
}
