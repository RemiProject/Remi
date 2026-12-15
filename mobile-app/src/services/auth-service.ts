import { BackendError, type createBackendClient } from './backend-core';

export type LoginInput = { password: string } & ({ identifier: string; email?: never } | { email: string; identifier?: never });
export interface RegisterInput {
  email: string; password: string; name: string; username: string; phoneNumber: string;
  countryCode?: string; localeCode?: string; timezone?: string; languageCode?: 'ar' | 'en';
}
export interface RegistrationReferences {
  countries: { code: string; name: string }[];
  locales: { code: string; name: string; languageCode: string }[];
}
export interface AuthTokens { accessToken: string; refreshToken: string; expiresInSeconds: number }
export interface CurrentUser {
  id: string; email: string; name: string; timezone: string; languageCode: string; emailVerifiedAt: string | null;
}
interface Session { accessToken: string; refreshToken: string; expiresAt: number }
export interface AuthStorage {
  invalidateWidgets?(reason?:'signedOut'|'disabled'|'expired'): void;
  refreshWidgets?(): void;
  revocations?: ReturnType<typeof import('./revocation-journal').revocationJournal>;
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  clear(): Promise<void>;
}
type Client = Pick<ReturnType<typeof createBackendClient>, 'graphql'> & { live?: () => Promise<void> };

// Match identity.inputs.ts, identity.types.ts, and AuthResolver in the backend.
export const authOperations = {
  register: 'mutation Register($input: RegisterInput!) { register(input: $input) { userId } }',
  references: 'query RegistrationReferences { countries { code name } locales { code name languageCode } }',
  requestReset: 'mutation RequestPasswordReset($input: RequestPasswordResetInput!) { requestPasswordReset(input: $input) }',
  reset: 'mutation ResetPassword($input: ResetPasswordInput!) { resetPassword(input: $input) }',
  login: 'mutation Login($input: LoginInput!) { login(input: $input) { accessToken refreshToken expiresInSeconds } }',
  me: 'query Me { me { id email name timezone languageCode emailVerifiedAt } }',
  refresh: 'mutation RefreshAccessToken($input: RefreshAccessTokenInput!) { refreshAccessToken(input: $input) { accessToken refreshToken expiresInSeconds } }',
  logout: 'mutation Logout($input: LogoutInput!) { logout(input: $input) }',
  deleteAccount: 'mutation DeleteAccount($input: DeleteAccountInput!) { deleteAccount(input: $input) }',
} as const;

export type DeleteAccountProof = { password: string } | { challenge: string; idToken: string };

export class AuthError extends Error {
  constructor(readonly code: 'NO_SESSION' | 'STORAGE' | 'INVALID_RESPONSE', message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const s = value as Session;
  return typeof s.accessToken === 'string' && !!s.accessToken && typeof s.refreshToken === 'string' && !!s.refreshToken
    && typeof s.expiresAt === 'number' && Number.isFinite(s.expiresAt) && s.expiresAt > 0;
}
function unauthenticated(error: unknown) {
  return error instanceof BackendError && (error.status === 401 || error.codes.includes('UNAUTHENTICATED'));
}

/** One instance per backend. All session operations serialize, including disk writes.
 * Authenticated GraphQL calls run concurrently; only session transitions serialize.
 * Never auto-retry refresh: its single-use token may have been consumed before a timeout.
 */
export function createAuthService(client: Client, storage: AuthStorage, backendUrl: string, now = Date.now) {
  let session: Session | null = null;
  // The last account details the server confirmed, kept with the session so Remi opens signed in without a connection.
  let cachedUser: CurrentUser | null = null;
  let loaded = false;
  let queue: Promise<unknown> = Promise.resolve();
  let pendingRefresh: Promise<void> | undefined;
  // Changes at account/session boundaries, but not during token rotation.
  let identityRevision = 0;
  function serial<T>(work: () => Promise<T>): Promise<T> {
    const result = queue.then(work);
    queue = result.catch(() => undefined);
    return result;
  }
  async function clear({ rotation = false, expired = false }: { rotation?: boolean; expired?:boolean } = {}) {
    if (!rotation) { identityRevision++; cachedUser = null; storage.invalidateWidgets?.(expired?'expired':'signedOut'); }
    session = null;
    loaded = true;
    try { await storage.clear(); }
    catch { throw new AuthError('STORAGE', 'Could not clear secure session storage.'); }
  }
  // Serialized with credential transitions. A proof authorizes only remote family revocation.
  async function revokePending() {
    const journal = storage.revocations;
    if (!journal) return;
    const pending = await journal.read(backendUrl);
    for (const proof of pending) {
      const response = await client.graphql<{ revokeOfflineSession: boolean }>(
        'mutation RevokeOfflineSession($proof:String!){revokeOfflineSession(proof:$proof)}', { proof });
      if (response.revokeOfflineSession !== true) throw new AuthError('INVALID_RESPONSE', 'Sign-out is pending.');
      await journal.remove(backendUrl, proof);
    }
  }
  async function load() {
    if (loaded) return;
    let raw: string | null;
    try { raw = await storage.read(); }
    catch { throw new AuthError('STORAGE', 'Could not read secure session storage.'); }
    if (raw !== null) {
      let record;
      try { record = JSON.parse(raw); } catch { /* invalid record is removed below */ }
      if (record?.version === 1 && record.backendUrl === backendUrl && isSession(record.session)) {
        identityRevision++;
        const journal = storage.revocations;
        if (journal && (await journal.read(backendUrl)).includes(journal.digest(record.session.refreshToken))) {
          await clear();
          return;
        }
        session = record.session;
        cachedUser = record.user && typeof record.user.id === 'string' ? record.user : null;
      }
      else await clear();
    }
    loaded = true;
  }
  function requireSession() {
    if (!session) throw new AuthError('NO_SESSION', 'Sign in is required.');
    return session;
  }
  async function save(tokens: AuthTokens, requestedAt: number, { rotation = false }: { rotation?: boolean } = {}) {
    if (!tokens || typeof tokens.accessToken !== 'string' || !tokens.accessToken
      || typeof tokens.refreshToken !== 'string' || !tokens.refreshToken
      || !Number.isFinite(tokens.expiresInSeconds) || tokens.expiresInSeconds <= 0) {
      await clear();
      throw new AuthError('INVALID_RESPONSE', 'Invalid authentication response.');
    }
    // Request start is conservative: network time does not extend server token lifetime.
    const next = { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken,
      expiresAt: requestedAt + tokens.expiresInSeconds * 1000 };
    if (!rotation) { cachedUser = null; storage.invalidateWidgets?.('disabled'); }
    try { await storage.write(JSON.stringify({ version: 1, backendUrl, session: next, user: cachedUser })); }
    catch {
      await clear();
      throw new AuthError('STORAGE', 'Could not save secure session storage.');
    }
    if (!rotation) identityRevision++;
    session = next;
    loaded = true;
  }
  async function rotate() {
    const previous = requireSession();
    // The refresh token is single-use and is dropped before the request. Offline, keep it: nothing has been sent yet.
    if (client.live) await client.live();
    const previousRevision = identityRevision;
    // Remove the single-use token before dispatch, including from disk. A crash or
    // ambiguous network failure must never restore/reuse an already rotated token.
    try {
      await clear({ rotation: true });
      const requestedAt = now();
      const result = await client.graphql<{ refreshAccessToken: AuthTokens }>(authOperations.refresh,
        { input: { refreshToken: previous.refreshToken } });
      await save(result.refreshAccessToken, requestedAt, { rotation: true });
    } catch (error) {
      // Rotation's temporary clear preserves identity only if replacement succeeds.
      // Invalid tokens/save failures may already have incremented through clear().
      if (identityRevision === previousRevision) { identityRevision++; storage.invalidateWidgets?.('expired'); }
      throw error;
    }
  }
  async function validSession(refresh = rotate) {
    await load();
    if (requireSession().expiresAt <= now() + 30000) await refresh();
    return requireSession();
  }
  function signedOut() {
    return new AuthError('NO_SESSION', 'Your session has expired. Please sign in again.');
  }
  async function refreshForRequest() {
    try { await rotate(); }
    catch (error) {
      if (session) throw error; // unreachable before anything was sent: still signed in, just offline
      throw signedOut(); // rotate already discarded the single-use refresh token.
    }
  }
  async function authenticatedGraphql<T>(query: string, variables: Record<string, unknown> = {}, householdId?: string): Promise<T> {
    const expectedRevision = loaded ? identityRevision : undefined;
    const initial = await serial(async () => {
      if (expectedRevision !== undefined && expectedRevision !== identityRevision) throw signedOut();
      await load();
      const previous = requireSession();
      const current = await validSession(refreshForRequest);
      return { current, refreshed: current !== previous, revision: identityRevision };
    });
    const send = async (current: Session): Promise<T> => {
      const data = await client.graphql<T>(query, variables, {
        accessToken: current.accessToken, ...(householdId ? { householdId } : {}),
      });
      return serial(async () => {
        if (initial.revision !== identityRevision || !session) throw signedOut();
        if (/^\s*mutation\b/.test(query) && !/mutation\s+(Widget|NotifyLanguage|RegisterDevice|RegisterPush)/.test(query)) storage.refreshWidgets?.();
        return data;
      });
    };
    try { return await send(initial.current); }
    catch (error) {
      if (!unauthenticated(error)) throw error;
    }
    const retrySession = await serial(async () => {
      if (initial.revision !== identityRevision) throw signedOut();
      const current = requireSession();
      // Another request (or explicit refresh) already rotated this rejected token.
      // This also handles late 401 responses arriving after that refresh finished.
      if (current !== initial.current) return current;
      if (initial.refreshed) {
        await clear({expired:true});
        throw signedOut();
      }
      await refreshForRequest();
      return requireSession();
    });
    try { return await send(retrySession); }
    catch (error) {
      if (!unauthenticated(error)) throw error;
      await serial(async () => {
        if (initial.revision === identityRevision && session === retrySession) await clear({expired:true});
      });
      throw signedOut();
    }
  }
  return {
    authenticatedGraphql,
    getIdentityRevision: () => identityRevision,
    retryRevocations: () => serial(async () => { await load(); await revokePending(); }),
    async getIdentityContext() {
      await serial(load);
      const revision = identityRevision;
      const { me } = await authenticatedGraphql<{ me: CurrentUser }>(authOperations.me);
      if (revision !== identityRevision) throw signedOut();
      if (typeof me?.id !== 'string' || !me.id) throw new AuthError('INVALID_RESPONSE', 'Missing signed-in user identity.');
      return { backendUrl, userId: me.id, revision };
    },
    async requestPasswordReset(email: string): Promise<void> {
      await client.graphql(authOperations.requestReset, { input: { email } });
    },
    resetPassword(token: string, newPassword: string): Promise<void> {
      return serial(async () => {
        await client.graphql(authOperations.reset, { input: { token, newPassword } });
        // Backend password reset revokes all sessions, including this device.
        await clear();
      });
    },
    async register(input: RegisterInput): Promise<{ userId: string }> {
      // Registration deliberately does not create or replace an authenticated session.
      return (await client.graphql<{ register: { userId: string } }>(authOperations.register, { input })).register;
    },
    registrationReferences(): Promise<RegistrationReferences> {
      return client.graphql<RegistrationReferences>(authOperations.references);
    },
    async beginGoogleLogin(): Promise<{ challenge: string; nonce: string }> {
      const result = await client.graphql<{ beginGoogleLogin: { challenge: string; nonce: string } }>(
        'mutation { beginGoogleLogin { challenge nonce } }',
      );
      return result.beginGoogleLogin;
    },
    registerWithGoogle(input: { idToken: string; challenge: string; name: string; username: string; phoneNumber: string; languageCode: string; consent: boolean }): Promise<void> {
      return serial(async () => {
        const requestedAt = now();
        const result = await client.graphql<{ registerWithGoogle: AuthTokens }>(
          'mutation GoogleRegister($idToken:String!,$challenge:String!,$name:String!,$username:String!,$phoneNumber:String!,$languageCode:String!,$consent:Boolean!){registerWithGoogle(idToken:$idToken,challenge:$challenge,name:$name,username:$username,phoneNumber:$phoneNumber,languageCode:$languageCode,consent:$consent){accessToken refreshToken expiresInSeconds}}',
          input,
        );
        await save(result.registerWithGoogle, requestedAt);
      });
    },
    async verifiedGoogleProfile(idToken: string, challenge: string) {
      type Profile = { email: string; firstName: string; lastName: string; username: string; existing: boolean };
      const result = await client.graphql<{ verifiedGoogleProfile: Profile }>(
        'mutation GoogleProfile($idToken:String!,$challenge:String!){verifiedGoogleProfile(idToken:$idToken,challenge:$challenge){email firstName lastName username existing}}',
        { idToken, challenge },
      );
      return result.verifiedGoogleProfile;
    },
    linkAndLoginWithGoogle(idToken: string, challenge: string, password: string): Promise<void> {
      return serial(async () => {
        const requestedAt = now();
        const result = await client.graphql<{ linkAndLoginWithGoogle: AuthTokens }>(
          'mutation GoogleLinkLogin($idToken:String!,$challenge:String!,$password:String!){linkAndLoginWithGoogle(idToken:$idToken,challenge:$challenge,password:$password){accessToken refreshToken expiresInSeconds}}',
          { idToken, challenge, password },
        );
        await save(result.linkAndLoginWithGoogle, requestedAt);
      });
    },
    loginWithGoogle(idToken: string, challenge: string): Promise<void> {
      return serial(async () => {
        const requestedAt = now();
        const result = await client.graphql<{ loginWithGoogle: AuthTokens }>(
          'mutation GoogleLogin($idToken: String!, $challenge: String!) { loginWithGoogle(idToken: $idToken, challenge: $challenge) { accessToken refreshToken expiresInSeconds } }',
          { idToken, challenge },
        );
        await save(result.loginWithGoogle, requestedAt);
      });
    },
    login(input: LoginInput): Promise<void> {
      return serial(async () => {
        const requestedAt = now();
        const result = await client.graphql<{ login: AuthTokens }>(authOperations.login,
          { input: { ...(input.identifier !== undefined ? { identifier: input.identifier } : { email: input.email }), password: input.password } });
        await save(result.login, requestedAt);
      });
    },
    me(): Promise<CurrentUser> {
      return serial(async () => {
        const remember = async (user: CurrentUser) => {
          cachedUser = user;
          const current = session;
          if (current) { try { await storage.write(JSON.stringify({ version: 1, backendUrl, session: current, user })); } catch { /* the session itself is already saved */ } }
          return user;
        };
        // Unreachable server (no HTTP status or a 5xx): open with the account the server last confirmed.
        const offline = (error: unknown) => error instanceof BackendError && !error.codes.length && (error.status === undefined || error.status >= 500);
        let current: Session;
        try { current = await validSession(); }
        catch (error) { if (offline(error) && cachedUser && session) return cachedUser; throw error; }
        try {
          return await remember((await client.graphql<{ me: CurrentUser }>(authOperations.me, {}, current)).me);
        } catch (error) {
          if (offline(error) && cachedUser) return cachedUser;
          if (!unauthenticated(error)) throw error;
          await rotate();
          try {
            return await remember((await client.graphql<{ me: CurrentUser }>(authOperations.me, {}, requireSession())).me);
          } catch (retryError) {
            if (unauthenticated(retryError)) await clear({expired:true});
            throw retryError;
          }
        }
      });
    },
    refreshAccessToken(): Promise<void> {
      if (!pendingRefresh) {
        pendingRefresh = serial(async () => { await load(); await rotate(); })
          .finally(() => { pendingRefresh = undefined; });
      }
      return pendingRefresh;
    },
    logout(): Promise<void> {
      return serial(async () => {
        try {
          await load();
          if (!session) return;
          if (storage.revocations) {
            await storage.revocations.add(backendUrl, session.refreshToken);
            await clear();
            await revokePending();
            return;
          }
          // Logout is guarded by a valid access token in the backend.
          const current = await validSession();
          await clear();
          const result = await client.graphql<{ logout: boolean }>(authOperations.logout,
            { input: { refreshToken: current.refreshToken } }, current);
          if (result.logout !== true) throw new AuthError('INVALID_RESPONSE', 'Logout was not confirmed by the server.');
        } finally {
          // Local sign-out happens even when server revocation fails; failure is reported.
          await clear();
        }
      });
    },
    /** Fresh proof only: a current password, or an unchanged deletion challenge with a fresh Google ID token. Never stored or retried. */
    deleteAccount(proof: DeleteAccountProof): Promise<void> {
      return serial(async () => {
        const input = 'password' in proof ? { password: proof.password } : { challenge: proof.challenge, idToken: proof.idToken };
        const result = await client.graphql<{ deleteAccount: boolean }>(authOperations.deleteAccount, { input }, await validSession());
        if (result.deleteAccount !== true) throw new AuthError('INVALID_RESPONSE', 'Deletion was not confirmed by the server.');
        // The server has revoked every session; only the local copy is left.
        await clear();
      });
    },
  };
}
