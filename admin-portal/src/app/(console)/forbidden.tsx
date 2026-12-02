import Link from 'next/link';
import { Card, PageHeader } from '@/components/ui';
import type { Messages } from '@/lib/i18n';

/** Shown when a signed-in staff member opens an area their roles do not include. The backend refuses the data too. */
export function ForbiddenPanel({ messages }: { messages: Messages }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={messages.module.forbiddenTitle} />
      <Card>
        <p className="text-sm text-muted">{messages.module.forbiddenBody}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
          {messages.module.backToOverview}
        </Link>
      </Card>
    </div>
  );
}
