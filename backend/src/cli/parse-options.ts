import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';
import { NyxError } from './nyx-error';

export type ParsedOptions = { values: Record<string, string | boolean | undefined>; positionals: string[] };

export function parseOptions(args: string[], options: ParseArgsOptionsConfig): ParsedOptions {
  try {
    const { values, positionals } = parseArgs({ args, options, allowPositionals: true, strict: true });
    const flat: ParsedOptions['values'] = {};
    for (const [key, value] of Object.entries(values)) if (typeof value !== 'object') flat[key] = value;
    return { values: flat, positionals };
  } catch (error) {
    throw new NyxError('errors.badArguments', { detail: error instanceof Error ? error.message : String(error) });
  }
}

export function optionText(parsed: ParsedOptions, key: string): string | null {
  const value = parsed.values[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function optionFlag(parsed: ParsedOptions, key: string): boolean {
  return parsed.values[key] === true;
}

export function optionNumber(parsed: ParsedOptions, key: string, fallback: number): number {
  const text = optionText(parsed, key);
  const value = text === null ? fallback : Number(text);
  if (!Number.isInteger(value) || value < 1) throw new NyxError('errors.badNumber', { option: key });
  return value;
}

export function optionList(parsed: ParsedOptions, key: string): string[] {
  return (optionText(parsed, key) ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
