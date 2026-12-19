import { foldText } from '#src/text/fold-text';

const MAX_CUE_PROMPT_LENGTH = 500;

// Folded phrases people use when they correct an agent or state a lasting preference.
const CUES = [
  /^hayir\b/,
  /\bbundan sonra\b/,
  /\bher zaman\b/,
  /\basla\b/,
  /\byanlis (anladin|yaptin|oldu)\b/,
  /\boyle degil\b/,
  /\bdemistim\b/,
  /\bistemiyorum\b/,
  /\btercih ediyorum\b/,
  /^no,/,
  /\bfrom now on\b/,
  /\bi prefer\b/,
  /\bthat'?s wrong\b/,
  /\bi told you\b/,
];

export function hasCorrectionCue(prompt: string): boolean {
  if (prompt.length > MAX_CUE_PROMPT_LENGTH) return false;
  const folded = foldText(prompt).trim();
  return CUES.some((cue) => cue.test(folded));
}
