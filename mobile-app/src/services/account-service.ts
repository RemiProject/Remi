import { getAuth } from '@/services/auth';
import operations from '@/contracts/account-operations.json';

export type AccountProfile = { id: string; email: string; name: string; firstName: string | null; lastName: string | null; phoneNumber: string | null; emailVerifiedAt: string | null; avatarUrl: string | null };
export const accountOperations = operations;

export async function getAccountProfile() {
  return (await getAuth().authenticatedGraphql<{ accountProfile: AccountProfile }>(accountOperations.profile)).accountProfile;
}
export async function updateAccountProfile(input: { firstName: string; lastName: string; phoneNumber: string | null }) {
  return (await getAuth().authenticatedGraphql<{ updateAccountProfile: AccountProfile }>(accountOperations.update, { input })).updateAccountProfile;
}
export async function changeAccountEmail(input: { email: string; password: string }) {
  await getAuth().authenticatedGraphql(accountOperations.changeEmail, { input });
}
export async function changeAccountPassword(input: { currentPassword: string; newPassword: string }) {
  await getAuth().authenticatedGraphql(accountOperations.changePassword, { input });
}
export async function exportPersonalData(password: string) {
  return (await getAuth().authenticatedGraphql<{ exportMyData: string }>(accountOperations.exportData, { input: { password } })).exportMyData;
}
export async function uploadAvatar(asset: { uri: string; mimeType: string; sizeBytes: number }, onProgress?: (progress: number) => void) {
  const auth = getAuth();
  const ticket = (await auth.authenticatedGraphql<{ requestAvatarUpload: { storageKey: string; uploadUrl: string; contentType: string } }>(accountOperations.requestAvatar, { input: { mimeType: asset.mimeType, sizeBytes: asset.sizeBytes } })).requestAvatarUpload;
  onProgress?.(0.2);
  const blob = await (await fetch(asset.uri)).blob();
  const response = await fetch(ticket.uploadUrl, { method: 'PUT', headers: { 'Content-Type': ticket.contentType, 'Content-Length': String(asset.sizeBytes) }, body: blob });
  if (!response.ok) throw new Error('The profile picture could not be uploaded. Please try again.');
  onProgress?.(0.85);
  const result = (await auth.authenticatedGraphql<{ confirmAvatarUpload: AccountProfile }>(accountOperations.confirmAvatar, { input: { storageKey: ticket.storageKey } })).confirmAvatarUpload;
  onProgress?.(1);
  return result;
}
export async function removeAvatar() { await getAuth().authenticatedGraphql(accountOperations.removeAvatar); }
