import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';

export function revocationJournal(read: (key: string) => Promise<string | null>, write: (key: string, value: string) => Promise<void>) {
  const digest = (s: string) => bytesToHex(sha256(s));
  const slot = (url: string) => 'remi.revoke.' + digest(url);
  async function list(url: string): Promise<string[]> {
    const raw = await read(slot(url));
    if (!raw) return [];
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries) || entries.some(p => typeof p !== 'string' || !/^[a-f0-9]{64}$/.test(p))) throw Error('Invalid sign-out queue.');
    return entries;
  }
  return {
    read: list,
    digest,
    async add(url: string, token: string) {
      await write(slot(url), JSON.stringify([...new Set([...(await list(url)), digest(token)])]));
    },
    async remove(url: string, proof: string) {
      await write(slot(url), JSON.stringify((await list(url)).filter(p => p !== proof)));
    },
  };
}
