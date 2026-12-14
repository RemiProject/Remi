import type { createAuthService } from './auth-service';
import { loadMyHouseholds, type Household } from './households-service';

export interface ActiveHouseholdStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

type Auth = Pick<ReturnType<typeof createAuthService>,
  'authenticatedGraphql' | 'getIdentityContext' | 'getIdentityRevision'>;
type Identity = Awaited<ReturnType<Auth['getIdentityContext']>>;
interface SelectionStorage {
  storage: ActiveHouseholdStorage;
  queue: Promise<unknown>;
}
interface Resolution { household: Household; identity: Identity }
interface Coordinator {
  selections: Map<ActiveHouseholdStorage, SelectionStorage>;
  pending?: Promise<Resolution>;
  pendingRevision?: number;
  activeContext?: string;
  revision: number;
}

export const createHouseholdMutation = 'mutation CreateHousehold($input: CreateHouseholdInput!) { createHousehold(input: $input) }';

export class ActiveHouseholdError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'ActiveHouseholdError';
  }
}

// Share resolution across callers using the same auth instance, even if their
// storage adapters differ. This is a client guard, not cross-device idempotency.
const coordinators = new WeakMap<Auth, Coordinator>();
const selectionListeners = new Set<() => void>();
export function subscribeHouseholdSelection(listener: () => void) { selectionListeners.add(listener); return () => { selectionListeners.delete(listener); }; }

export function activeHouseholdKey(backendUrl: string, userId: string) {
  return 'remi.cookbook.active-household.v1:' + JSON.stringify([backendUrl, userId]);
}

export async function setActiveHousehold(auth: Auth, storage: ActiveHouseholdStorage, householdId: string): Promise<void> {
  const identity = await auth.getIdentityContext();
  const memberships = await loadMyHouseholds(auth);
  assertIdentity(auth, identity);
  if (!memberships.some(membership => membership.household.id === householdId)) throw new ActiveHouseholdError('You are not a member of this household.');
  const coordinator = coordinatorFor(auth);
  if (coordinator.pending) await coordinator.pending.catch(() => undefined);
  assertIdentity(auth, identity);
  let selection = coordinator.selections.get(storage);
  if (!selection) { selection = { storage, queue: Promise.resolve() }; coordinator.selections.set(storage, selection); }
  await enqueue(selection, async () => {
    assertIdentity(auth, identity);
    await storage.setItem(activeHouseholdKey(identity.backendUrl, identity.userId), householdId);
    assertIdentity(auth, identity);
  });
  coordinator.activeContext = undefined;
  coordinator.revision++;
  selectionListeners.forEach(listener => listener());
}

function enqueue<T>(selection: SelectionStorage, work: () => Promise<T>): Promise<T> {
  const result = selection.queue.then(work);
  selection.queue = result.catch(() => undefined);
  return result;
}

function coordinatorFor(auth: Auth) {
  let coordinator = coordinators.get(auth);
  if (!coordinator) {
    coordinator = { selections: new Map(), revision: 0 };
    coordinators.set(auth, coordinator);
  }
  return coordinator;
}

/** Tracks observed selection changes, including switching away and back. */
export function getActiveHouseholdRevision(auth: Auth): number {
  return coordinators.get(auth)?.revision ?? 0;
}

function assertIdentity(auth: Auth, identity: Identity) {
  if (auth.getIdentityRevision() !== identity.revision) {
    throw new ActiveHouseholdError('Your account changed while selecting a household. Please try again.');
  }
}

async function select(auth: Auth, selection: SelectionStorage): Promise<Resolution> {
  const identity = await auth.getIdentityContext();
  assertIdentity(auth, identity);
  const key = activeHouseholdKey(identity.backendUrl, identity.userId);
  const savedId = await enqueue(selection, () => selection.storage.getItem(key));
  assertIdentity(auth, identity);
  const memberships = await loadMyHouseholds(auth);
  assertIdentity(auth, identity);
  if (!Array.isArray(memberships) || memberships.some(m => !m?.household?.id)) {
    throw new ActiveHouseholdError('The backend returned invalid household memberships.');
  }
  let household = memberships.find(m => m.household.id === savedId)?.household ?? memberships[0]?.household;
  if (!household) {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!timezone) throw new ActiveHouseholdError('Could not determine the device timezone.');
    // Reject invalid timezone values rather than sending a guessed timezone.
    new Intl.DateTimeFormat('en', { timeZone: timezone });
    const input = { name: 'My Kitchen', timezone };
    const data = await auth.authenticatedGraphql<{ createHousehold: string }>(createHouseholdMutation, { input });
    assertIdentity(auth, identity);
    if (typeof data.createHousehold !== 'string' || !data.createHousehold) {
      throw new ActiveHouseholdError('The backend did not return the created household ID.');
    }
    household = { id: data.createHousehold, ...input };
  }
  return { household, identity };
}

/** No provider, screen or inventory fallback. Revalidate membership on every resolution. */
export async function resolveActiveHousehold(auth: Auth, storage: ActiveHouseholdStorage): Promise<Household> {
  try {
    const coordinator = coordinatorFor(auth);
    let selection = coordinator.selections.get(storage);
    if (!selection) {
      selection = { storage, queue: Promise.resolve() };
      coordinator.selections.set(storage, selection);
    }
    const revision = auth.getIdentityRevision();
    if (!coordinator.pending || coordinator.pendingRevision !== revision) {
      const pending = select(auth, selection);
      coordinator.pending = pending;
      coordinator.pendingRevision = revision;
      // Clear both successful and rejected work, allowing explicit retries.
      const clear = () => { if (coordinator.pending === pending) coordinator.pending = undefined; };
      void pending.then(clear, clear);
    }
    const { household, identity } = await coordinator.pending;
    assertIdentity(auth, identity);
    const key = activeHouseholdKey(identity.backendUrl, identity.userId);
    await enqueue(selection, async () => {
      assertIdentity(auth, identity);
      await storage.setItem(key, household.id);
      assertIdentity(auth, identity);
    });
    const activeContext = JSON.stringify([identity.revision, household.id, household.timezone]);
    if (coordinator.activeContext !== activeContext) {
      coordinator.activeContext = activeContext;
      coordinator.revision++;
    }
    return household;
  } catch (error) {
    if (error instanceof ActiveHouseholdError) throw error;
    throw new ActiveHouseholdError('Could not resolve the active household. Check your connection and sign-in, then try again.', error);
  }
}
