import type { ReceiptLineMatch } from '@/domain/receipt-review';
import { kitchenRequest } from './kitchen-api';

export interface BarcodeLabel {
  per: '100g' | '100ml';
  calories: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null;
  fiberG: number | null; sugarG: number | null; sodiumMg: number | null; servingG: number | null;
  source: string | null; sourceUrl: string | null;
}
export interface BarcodeProduct {
  barcode: string; source: 'REMI' | 'OPEN_FOOD_FACTS'; name: string; nameAr: string | null; brand: string | null;
  packageSize: string | null; packageUnit: 'GRAM' | 'MILLILITER' | 'PIECE' | 'KILOGRAM' | 'LITER' | null;
  label: BarcodeLabel | null; match: ReceiptLineMatch;
}

const option = 'foodId name arabicName categoryCode categoryName defaultUnit gramsPerPiece storageLocation keeps { counter fridge freezer ripensAtRoomTemp } score';
const query = `query ProductByBarcode($barcode: String!) { productByBarcode(barcode: $barcode) {
  barcode source name nameAr brand packageSize packageUnit
  label { per calories proteinG carbsG fatG fiberG sugarG sodiumMg servingG source sourceUrl }
  match { query confidence food { ${option} } alternatives { ${option} } inKitchen { quantity unit } } } }`;

/** Remi's catalogue first, then Open Food Facts (on the server). Null when nobody knows the code. */
export async function productByBarcode(barcode: string): Promise<BarcodeProduct | null> {
  return (await kitchenRequest<{ productByBarcode: BarcodeProduct | null }>(query, { barcode })).productByBarcode;
}

/** EAN-13, EAN-8, UPC-A and UPC-E carry 8 to 14 digits; anything else is not a product barcode. */
export const isProductBarcode = (code: string) => /^\d{8,14}$/.test(code);
