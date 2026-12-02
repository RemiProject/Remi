import Image from 'next/image';
import { clsx } from 'clsx';

/** Official Remy assets copied from mobile-app/assets/brand. Never redrawn or replaced. */
export function RemyMark({ className }: { className?: string }) {
  return <Image src="/brand/logo.png" alt="" width={900} height={1062} className={clsx('brand-invert h-10 w-auto', className)} priority />;
}

export function RemyWordmark({ className }: { className?: string }) {
  return <Image src="/brand/wordmark.png" alt="Remy" width={690} height={238} className={clsx('brand-invert h-7 w-auto', className)} priority />;
}
