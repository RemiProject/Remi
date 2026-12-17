import type { ReceiveReceiptInput } from './receipt-api';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';

type Store = {
  read(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};
let tail = Promise.resolve();
function serial<T>(work: () => Promise<T>) {
  const result = tail.then(work);
  tail = result.then(() => undefined, () => undefined);
  return result;
}
export function receiptJournal(store: Store, backend: string, owner: string) {
  if (!owner || !backend) throw Error('Missing scope');
  const key = 'receipt.v1.' + bytesToHex(sha256(JSON.stringify([backend, owner])));
  async function read(): Promise<{ household: string; input: ReceiveReceiptInput } | null> {
    const raw = await store.read(key);
    if (!raw) return null;
    const record = JSON.parse(raw);
    if (!record?.household || !record.input?.idempotencyKey || !record.input.items?.length) throw Error('Invalid pending receipt');
    return record;
  }
  return {
    read: () => serial(read),
    stage: (household: string, input: ReceiveReceiptInput) => serial(async () => {
      if (!household) throw Error('Missing household');
      const saved = await read();
      const next = JSON.stringify({ household, input });
      if (saved && JSON.stringify(saved) !== next) throw Error('Another receipt is pending');
      if (!saved) await store.save(key, next);
    }),
    finish: (id: string) => serial(async () => {
      if ((await read())?.input.idempotencyKey === id) await store.remove(key);
    }),
    purge: () => serial(() => store.remove(key)),
  };
}
