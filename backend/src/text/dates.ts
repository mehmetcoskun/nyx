const DATE_LENGTH = 10;
export const DAY_MS = 86_400_000;

export function toDateString(date: Date): string {
  return date.toISOString().slice(0, DATE_LENGTH);
}

export function today(): string {
  return toDateString(new Date());
}
