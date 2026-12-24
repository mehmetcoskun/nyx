import { PERCENT } from '@/lib/format-number';
import type { Metric } from './machine-rows';

const BYTES_PER_MEGABYTE = 1024 ** 2;
const MOST_MEGABYTES = 999;
const BYTES_PER_GIGABYTE = 1024 ** 3;

function format(value: number, language: string, options: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language, options).format(value);
}

export function formatLoad(value: number, metric: Metric, language: string): string {
  if (metric === 'cpu') return format(value / PERCENT, language, { style: 'percent', maximumFractionDigits: 1 });
  if (metric === 'memory' && value < MOST_MEGABYTES * BYTES_PER_MEGABYTE)
    return `${format(value / BYTES_PER_MEGABYTE, language, { maximumFractionDigits: 0 })} MB`;
  if (metric === 'memory') return `${format(value / BYTES_PER_GIGABYTE, language, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} GB`;
  return `${format(value, language, { maximumFractionDigits: value < 1 ? 2 : 1 })} W`;
}
