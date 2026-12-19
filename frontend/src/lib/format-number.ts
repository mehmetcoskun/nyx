const COMPACT: Intl.NumberFormatOptions = { notation: 'compact', maximumFractionDigits: 1 };
export const PERCENT = 100;

export function formatCompact(value: number, language: string): string {
  return new Intl.NumberFormat(language, COMPACT).format(value);
}

export function toPercent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * PERCENT) : 0;
}
