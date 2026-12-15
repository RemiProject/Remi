import { getAuth } from '@/services/auth';
import { getBackend } from './backend';
import { requestGoogleIdToken } from './google-sign-in';
import { intakeImageBytes } from './intake-media-bytes';
import operations from '@/contracts/account-operations.json';

export type AccountProfile = {
  id: string;
  email: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  emailVerifiedAt: string | null;
  avatarUrl: string | null;
};
export const accountOperations = operations;

export async function getAccountProfile() {
  return (await getAuth().authenticatedGraphql<{ accountProfile: AccountProfile }>(accountOperations.profile))
    .accountProfile;
}
export async function updateAccountProfile(input: { firstName: string; lastName: string; phoneNumber: string | null }) {
  return (
    await getAuth().authenticatedGraphql<{ updateAccountProfile: AccountProfile }>(accountOperations.update, { input })
  ).updateAccountProfile;
}
export async function changeAccountEmail(input: { email: string; password: string }) {
  await getAuth().authenticatedGraphql(accountOperations.changeEmail, { input });
}
export async function changeAccountPassword(input: { currentPassword: string; newPassword: string }) {
  await getAuth().authenticatedGraphql(accountOperations.changePassword, { input });
}
export async function exportPersonalData(password: string | null) {
  const auth = getAuth(),
    revision = auth.getIdentityRevision();
  let input: { password: string } | { challenge: string; idToken: string };
  if (password === null) {
    const {
      beginGoogleExport: { challenge, nonce },
    } = await auth.authenticatedGraphql<{ beginGoogleExport: { challenge: string; nonce: string } }>(
      'mutation BeginGoogleExport { beginGoogleExport { challenge nonce } }',
    );
    const idToken = await requestGoogleIdToken(nonce);
    if (!idToken || revision !== auth.getIdentityRevision()) throw Error('Account changed');
    input = { challenge, idToken };
  } else input = { password };
  return (await auth.authenticatedGraphql<{ exportMyData: string }>(accountOperations.exportData, { input }))
    .exportMyData;
}

export async function uploadAvatar(uri: string, onProgress?: (progress: number) => void) {
  const auth = getAuth(),
    revision = auth.getIdentityRevision();
  const check = () => {
    if (revision !== auth.getIdentityRevision()) throw Error('Account changed');
  };
  const image = await intakeImageBytes(uri);
  check();
  if (image.sizeBytes > 6 * 1024 * 1024) throw Error('Invalid image');
  const bytes = new Uint8Array(image.body);
  const mimeType =
    bytes[0] === 255 && bytes[1] === 216 ? 'image/jpeg' : bytes[0] === 137 ? 'image/png' : image.mimeType;
  const { requestAvatarUpload: ticket } = await auth.authenticatedGraphql<{
    requestAvatarUpload: { storageKey: string; uploadUrl: string; contentType: string };
  }>(accountOperations.requestAvatar, { input: { mimeType, sizeBytes: image.sizeBytes } });
  check();
  if (ticket.uploadUrl !== '/account/avatar') throw Error('Unsupported upload destination');
  onProgress?.(0.2);
  const response = await fetch(getBackend().url + ticket.uploadUrl, {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + ticket.storageKey, 'Content-Type': ticket.contentType },
    body: image.body,
  });
  check();
  if (!response.ok) throw new Error('Invalid upload');
  onProgress?.(0.85);
  const result = (
    await auth.authenticatedGraphql<{ confirmAvatarUpload: AccountProfile }>(accountOperations.confirmAvatar, {
      input: { storageKey: ticket.storageKey },
    })
  ).confirmAvatarUpload;
  onProgress?.(1);
  return result;
}
export async function removeAvatar() {
  const { removeAvatar } = await getAuth().authenticatedGraphql<{ removeAvatar: boolean }>(
    accountOperations.removeAvatar,
  );
  if (!removeAvatar) throw Error('Remove failed');
}

export const beginGoogleDeletionOperation = 'mutation BeginGoogleDeletion { beginGoogleDeletion { challenge nonce } }';
/** Google-only accounts: a deletion-only challenge plus a fresh ID token for its nonce. Null when the person cancels.
 * Never reuses a login, export or link challenge, and keeps nothing after the call. */
export async function googleDeletionProof(): Promise<{ challenge: string; idToken: string } | null> {
  const auth = getAuth(),
    revision = auth.getIdentityRevision();
  const {
    beginGoogleDeletion: { challenge, nonce },
  } = await auth.authenticatedGraphql<{ beginGoogleDeletion: { challenge: string; nonce: string } }>(
    beginGoogleDeletionOperation,
  );
  const idToken = await requestGoogleIdToken(nonce);
  if (revision !== auth.getIdentityRevision()) throw Error('Account changed');
  return idToken ? { challenge, idToken } : null;
}
