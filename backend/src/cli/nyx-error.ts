export type TranslationValues = Record<string, string | number>;

// Carries a translation key so the message reaches the user in their own language.
export class NyxError extends Error {
  readonly key: string;
  readonly values: TranslationValues;

  constructor(key: string, values: TranslationValues = {}) {
    super(key);
    this.key = key;
    this.values = values;
  }
}
