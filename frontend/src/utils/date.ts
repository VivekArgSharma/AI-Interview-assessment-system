/**
 * Parse an ISO timestamp string from the backend (which uses naive UTC datetimes
 * without a trailing 'Z' or timezone offset) into a local Date object.
 */
export function parseUtcDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const hasTz = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso);
  const parsed = new Date(hasTz ? iso : `${iso}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
