import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { readBrand, writeBrand, type Brand } from '#src/studio/brand';
import { requireVault } from '#src/vault/current-vault';

const KEYS = ['name', 'ink', 'accent', 'paper', 'font', 'voice', 'logo'] as const;

// With no options it only prints the brand; any option given is saved to brand.md in the vault.
export const brandCommand: Command = {
  name: 'brand',
  run: (args) => {
    const parsed = parseOptions(args, Object.fromEntries(KEYS.map((key) => [key, { type: 'string' as const }])));
    const changes: Partial<Brand> = {};
    for (const key of KEYS) {
      const value = optionText(parsed, key);
      if (value !== null) changes[key] = value;
    }
    const vault = requireVault();
    const brand = Object.keys(changes).length > 0 ? writeBrand(vault, changes) : readBrand(vault);
    for (const key of KEYS) writeLine(`${key}: ${brand[key]}`);
  },
};
