/** What still stands between a scanned package and its confirm button. Pure, so the screen can never show a dead button without a reason. */
export type BarcodeReviewBlocker = 'chooseFood' | 'amount' | null;

export function barcodeAmountValid(amount: string): boolean {
  return /^\d+(?:\.\d{1,3})?$/.test(amount.trim()) && Number(amount) > 0;
}

export function barcodeReviewBlocker(input: { foodChosen: boolean; amount: string }): BarcodeReviewBlocker {
  if (!input.foodChosen) return 'chooseFood';
  if (!barcodeAmountValid(input.amount)) return 'amount';
  return null;
}

export const barcodeReviewMessages = {
  en: {
    packageFound: 'Package found. Choose which food it is below so Remi can add it.',
    chooseFood: 'Choose which food this is to continue.',
    amount: 'Enter an amount above 0, with up to three decimals.',
  },
  ar: {
    packageFound: 'تم التعرّف على العبوة. اختر نوع الطعام بالأسفل ليضيفه ريمي.',
    chooseFood: 'اختر نوع هذا الطعام للمتابعة.',
    amount: 'أدخل كمية أكبر من صفر، بثلاثة أرقام عشرية على الأكثر.',
  },
} as const;
