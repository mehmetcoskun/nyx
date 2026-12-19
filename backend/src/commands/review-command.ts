import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionNumber, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { reviewNotes } from '#src/review/review-notes';
import { requireVault } from '#src/vault/current-vault';

const DEFAULT_STALE_DAYS = 180;

function section(title: string, lines: string[]): void {
  if (lines.length === 0) return;
  writeLine(`\n${title}`);
  for (const line of lines) writeLine(`  - ${line}`);
}

export const reviewCommand: Command = {
  name: 'review',
  run: (args) => {
    const parsed = parseOptions(args, { days: { type: 'string' } });
    const days = optionNumber(parsed, 'days', DEFAULT_STALE_DAYS);
    const report = reviewNotes(requireVault(), days);
    const total = report.stale.length + report.empty.length + report.duplicates.length + report.brokenLinks.length;
    writeLine(t(total === 0 ? 'review.clean' : 'review.found', { number: total }));
    section(
      t('review.stale', { days }),
      report.stale.map((note) => `${note.path} (${note.updated})`),
    );
    section(
      t('review.empty'),
      report.empty.map((note) => note.path),
    );
    section(
      t('review.duplicates'),
      report.duplicates.map(([left, right]) => `${left.path} ↔ ${right.path}`),
    );
    section(
      t('review.brokenLinks'),
      report.brokenLinks.map((link) => `${link.note.path} → [[${link.target}]]`),
    );
  },
};
