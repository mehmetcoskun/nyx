import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { t } from '#src/locales/translate';
import { formatMarkdown, parseMarkdown, readText } from '#src/notes/frontmatter';

export type Brand = { name: string; ink: string; accent: string; paper: string; font: string; voice: string; logo: string };

const BRAND_FILE = 'brand.md';
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const DEFAULT_BRAND: Brand = { name: '', ink: '#111111', accent: '#2B4BFF', paper: '#FFFFFF', font: 'Helvetica', voice: '', logo: '' };
const BRAND_KEYS = Object.keys(DEFAULT_BRAND);

function isBrandKey(key: string): key is keyof Brand {
  return BRAND_KEYS.includes(key);
}

// The brand lives in the vault as a note, so agents can read it and the person can edit it like any other file.
export function readBrand(vault: string): Brand {
  const path = join(vault, BRAND_FILE);
  if (!existsSync(path)) return { ...DEFAULT_BRAND };
  const { data } = parseMarkdown(readFileSync(path, 'utf8'));
  const brand = { ...DEFAULT_BRAND };
  for (const key of BRAND_KEYS) {
    const value = readText(data, key);
    if (value !== null && isBrandKey(key)) brand[key] = value;
  }
  return brand;
}

export function writeBrand(vault: string, changes: Partial<Brand>): Brand {
  const brand = { ...readBrand(vault), ...changes };
  for (const color of [brand.ink, brand.accent, brand.paper]) if (!HEX_COLOR.test(color)) throw new NyxError('errors.badColor', { color });
  if (brand.logo && !existsSync(join(vault, brand.logo))) throw new NyxError('errors.noteMissing', { path: brand.logo });
  writeFileSync(join(vault, BRAND_FILE), formatMarkdown({ ...brand }, `# ${t('studio.brandTitle')}\n\n${t('studio.brandBody')}\n`));
  return brand;
}

// Image models follow a short style line better than a long brief.
export function brandStyle(brand: Brand): string {
  const voice = brand.voice ? ` Mood: ${brand.voice}.` : '';
  return `Visual style: main color ${brand.ink}, accent ${brand.accent}, background ${brand.paper}.${voice}`;
}
