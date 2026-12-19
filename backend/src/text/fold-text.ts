const TURKISH_LOCALE = 'tr';

// Search must match "çalışma" and "calisma" alike, so Turkish letters are folded to their ASCII base.
const FOLDS: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function foldText(text: string): string {
  // macOS gives file names in decomposed form (s + combining cedilla); composing first keeps ş a single letter.
  const lowered = text.normalize('NFC').toLocaleLowerCase(TURKISH_LOCALE);
  return lowered.replace(/[çğıöşüâîû]/g, (letter) => FOLDS[letter] ?? letter);
}
