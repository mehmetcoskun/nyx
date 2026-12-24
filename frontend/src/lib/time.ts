const TIME_OPTIONS: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
const MINUTES_PER_HOUR = 60;
const DAY_OPTIONS: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };

export function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString();
}

export function formatTime(iso: string, language: string): string {
  return new Date(iso).toLocaleTimeString(language, TIME_OPTIONS);
}

export function formatDay(iso: string, language: string): string {
  return new Date(iso).toLocaleDateString(language, DAY_OPTIONS);
}

// Today shows the clock, older moments the date: the list is about recency. Notes carry only a day, so they have no clock to show.
export function formatMoment(iso: string, language: string): string {
  const hasClock = iso.includes('T');
  return hasClock && isToday(iso) ? formatTime(iso, language) : formatDay(iso, language);
}

export function toIso(time: number): string {
  return new Date(time).toISOString();
}

export function hourOf(iso: string): number {
  const date = new Date(iso);
  return date.getHours() + date.getMinutes() / MINUTES_PER_HOUR;
}
