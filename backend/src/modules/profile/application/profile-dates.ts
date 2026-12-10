/**
 * myProfile is read as one jsonb document, and jsonb carries timestamps and dates as strings. The GraphQL DateTime
 * scalar serializes only Date objects (anything else becomes null, which graphql-js rejects as a field error), so
 * every date on the document is turned back into a Date here. Unparseable values ('infinity') become null.
 */
export function toDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isFinite(date.getTime()) ? date : null;
}

type Row = Record<string, any>;

/** The profile document with birthDate, bodyDataConsentAt, the goal's dates and diagnosedAt as Date objects. */
export function withProfileDates<T extends Row>(data: T): T {
  const result: Row = { ...data };
  if (data.profile) result.profile = { ...data.profile, birthDate: toDate(data.profile.birthDate), bodyDataConsentAt: toDate(data.profile.bodyDataConsentAt) };
  if (data.goal) result.goal = { ...data.goal, startedAt: toDate(data.goal.startedAt), endedAt: toDate(data.goal.endedAt) };
  if (Array.isArray(data.healthConditions)) result.healthConditions = data.healthConditions.map((row: Row) => ({ ...row, diagnosedAt: toDate(row.diagnosedAt) }));
  return result as T;
}
