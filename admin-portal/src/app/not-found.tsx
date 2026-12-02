import Link from 'next/link';
import { messagesFor } from '@/lib/i18n';
import { Card, PageHeader } from '@/components/ui';

/** Not-found uses the default locale: this page renders outside the console layout. */
export default function NotFound() {
  const m = messagesFor('en');
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <PageHeader title={m.module.notFoundTitle} />
      <Card>
        <p className="text-sm text-muted">{m.module.notFoundBody}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
          {m.module.backToOverview}
        </Link>
      </Card>
    </main>
  );
}
