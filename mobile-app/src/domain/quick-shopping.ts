import type { Unit } from '@/services/kitchen-api';

export type QuickShoppingLine = { name: string; quantity: string; unit: Unit };
const units: Record<string, Unit> = {
  g: 'GRAM', gram: 'GRAM', grams: 'GRAM', غ: 'GRAM',
  kg: 'KILOGRAM', kilogram: 'KILOGRAM', kilograms: 'KILOGRAM', كغ: 'KILOGRAM',
  ml: 'MILLILITER', milliliter: 'MILLILITER', milliliters: 'MILLILITER', مل: 'MILLILITER',
  l: 'LITER', liter: 'LITER', liters: 'LITER', لتر: 'LITER',
  pc: 'PIECE', pcs: 'PIECE', piece: 'PIECE', pieces: 'PIECE', قطعة: 'PIECE', قطع: 'PIECE',
};
const toLatinDigits = (value: string) => value.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

/** Parses one compact grocery entry. A missing quantity deliberately remains 1 piece. */
export function parseQuickShoppingLine(raw: string): QuickShoppingLine | null {
  const line = toLatinDigits(raw).trim().replace(/\s+/g, ' ');
  if (!line || line.length > 100) return null;
  const withUnit = /^(.*?)\s+(\d+(?:[.,]\d+)?)\s*([\p{L}]+)$/u.exec(line);
  const withCount = /^(.*?)\s+(\d+(?:[.,]\d+)?)$/u.exec(line);
  const match = withUnit ?? withCount;
  const name = (match?.[1] ?? line).trim(); const quantity = match?.[2]?.replace(',', '.') ?? '1'; const unit = withUnit?.[3]?.toLocaleLowerCase();
  if (!name || !/^\d+(?:\.\d+)?$/.test(quantity) || Number(quantity) <= 0 || !Number.isFinite(Number(quantity))) return null;
  if (withUnit && (!unit || !units[unit])) return null;
  return { name, quantity, unit: unit ? units[unit] : 'PIECE' };
}
