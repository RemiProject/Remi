'use client';

import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import type { Messages } from '@/lib/i18n';
import { Badge } from '@/components/ui';

export interface AuditRow {
  id: string;
  time: string;
  action: string;
  outcome: 'SUCCESS' | 'DENIED' | 'FAILURE';
  actor: string;
  target: string;
  request: string;
}

const buildColumns = (m: Messages) => {
  const helper = createColumnHelper<AuditRow>();
  return [
    helper.accessor('time', { header: m.audit.time, cell: (c) => <span className="whitespace-nowrap">{c.getValue()}</span> }),
    helper.accessor('action', { header: m.audit.action, cell: (c) => <span className="font-medium">{c.getValue()}</span> }),
    helper.accessor('outcome', {
      header: m.audit.outcome,
      cell: (c) => <Badge tone={c.getValue() === 'SUCCESS' ? 'success' : 'danger'}>{m.audit.outcomes[c.getValue()]}</Badge>,
    }),
    helper.accessor('actor', { header: m.audit.actor, cell: (c) => <code className="text-xs">{c.getValue()}</code> }),
    helper.accessor('target', { header: m.audit.target, cell: (c) => <span className="text-muted">{c.getValue()}</span> }),
    helper.accessor('request', { header: m.audit.request, cell: (c) => <code className="text-xs text-muted">{c.getValue()}</code> }),
  ];
};

export function AuditTable({ rows, messages, emptyText }: { rows: AuditRow[]; messages: Messages; emptyText: string }) {
  const table = useReactTable({ data: rows, columns: buildColumns(messages), getCoreRowModel: getCoreRowModel() });
  if (rows.length === 0) return <p className="p-5 text-sm text-muted">{emptyText}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-start text-sm">
        <thead className="border-b border-border bg-surface-muted text-xs uppercase tracking-wide text-muted">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((h) => (
                <th key={h.id} scope="col" className="px-4 py-3 text-start font-medium">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b border-border last:border-0">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3 align-top">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
