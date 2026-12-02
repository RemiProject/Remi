import 'server-only';
import { cookies } from 'next/headers';

/** Only the Control Center's own cookies are forwarded to the backend. */
const FORWARDED_COOKIE_PREFIX = 'remy_admin_';

export const backendOrigin = (): string => process.env.ADMIN_API_ORIGIN ?? 'http://localhost:3000';

export interface BackendResult<T> {
  status: number;
  data: T | null;
}

/** Server-side GET to the backend with the staff member's session cookies. Never caches. */
export async function backendGet<T>(path: string): Promise<BackendResult<T>> {
  const jar = await cookies();
  const cookieHeader = jar
    .getAll()
    .filter((c) => c.name.startsWith(FORWARDED_COOKIE_PREFIX))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
  try {
    const res = await fetch(`${backendOrigin()}${path}`, {
      headers: { cookie: cookieHeader, accept: 'application/json' },
      cache: 'no-store',
    });
    const data = res.status === 204 ? null : ((await res.json().catch(() => null)) as T | null);
    return { status: res.status, data };
  } catch {
    return { status: 503, data: null };
  }
}
