const DATE_LENGTH = 10;
export const DAY_MS = 86_400_000;

export function toDateString(date: Date): string {
  return date.toISOString().slice(0, DATE_LENGTH);
}

export function today(): string {
  return toDateString(new Date());
}

const MONTH_OFFSET = 1;
const PAD = 2;

// Usage is grouped by the day the user lived it, not by the UTC day.
export function toLocalDay(date: Date): string {
  const month = String(date.getMonth() + MONTH_OFFSET).padStart(PAD, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(PAD, '0')}`;
}
