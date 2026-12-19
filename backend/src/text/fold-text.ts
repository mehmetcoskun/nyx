const TURKISH_LOCALE = 'tr';

// Search must match "çalışma" and "calisma" alike, so Turkish letters are folded to their ASCII base.
const FOLDS: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function foldText(text: string): string {
  const lowered = text.toLocaleLowerCase(TURKISH_LOCALE);
  return lowered.replace(/[çğıöşüâîû]/g, (letter) => FOLDS[letter] ?? letter);
}
