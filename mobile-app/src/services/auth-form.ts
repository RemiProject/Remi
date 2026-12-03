export const phoneCountries = [
  { code: 'EG', callingCode: '+20', name: { en: 'Egypt', ar: 'مصر' }, nationalPattern: /^1[0125][0-9]{8}$/ },
  { code: 'SA', callingCode: '+966', name: { en: 'Saudi Arabia', ar: 'السعودية' }, nationalPattern: /^5[0-9]{8}$/ },
] as const;
export type PhoneCountry = (typeof phoneCountries)[number]['code'];
export interface AuthDraft { firstName: string; lastName: string; username: string; phoneNumber: string; email: string; password: string; identifier: string; consent: boolean }
export const emptyAuthDraft: AuthDraft = { firstName: '', lastName: '', username: '', phoneNumber: '', email: '', password: '', identifier: '', consent: false };
export const passwordRules = (value: string) => ({ length: value.length >= 8 && value.length <= 128, uppercase: /[A-Z]/.test(value), number: /[0-9]/.test(value), special: /[\p{P}\p{S}]/u.test(value) });
export const isEmailAddress = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= 254;
export const isUsername = (value: string) => /^[a-zA-Z][a-zA-Z0-9_]{2,29}$/.test(value.trim());
export function normalizePhone(value: string, countryCode: PhoneCountry) {
  const country = phoneCountries.find(entry => entry.code === countryCode)!;
  const cleaned = value.replace(/[\s()\-]/g, '');
  if (cleaned.startsWith('+')) return cleaned.startsWith(country.callingCode) && country.nationalPattern.test(cleaned.slice(country.callingCode.length)) ? cleaned : '';
  const national = cleaned.replace(/^0/, '');
  return country.nationalPattern.test(national) ? `${country.callingCode}${national}` : '';
}
export function normalizeSupportedPhone(value: string) {
  for (const country of phoneCountries) {
    const normalized = normalizePhone(value, country.code);
    if (normalized) return normalized;
  }
  return '';
}
export function validateAuthDraft(draft: AuthDraft, signup: boolean, _country?: PhoneCountry) {
  const errors: Partial<Record<keyof AuthDraft, string>> = {};
  if (!signup) {
    const id = draft.identifier.trim();
    if (!isEmailAddress(id) && !isUsername(id)) errors.identifier = 'identifierInvalid';
    if (!draft.password || draft.password.length > 128) errors.password = 'passwordLogin';
    return errors;
  }
  if (!draft.firstName.trim() || draft.firstName.trim().length > 50) errors.firstName = 'firstNameInvalid';
  if (!draft.lastName.trim() || draft.lastName.trim().length > 50) errors.lastName = 'lastNameInvalid';
  if (!isUsername(draft.username)) errors.username = 'usernameInvalid';
  if (!normalizeSupportedPhone(draft.phoneNumber)) errors.phoneNumber = 'phoneInvalid';
  if (!isEmailAddress(draft.email)) errors.email = 'emailInvalid';
  if (!Object.values(passwordRules(draft.password)).every(Boolean)) errors.password = 'passwordSignup';
  if (!draft.consent) errors.consent = 'consentRequired';
  return errors;
}
