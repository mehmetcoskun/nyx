export type Format = { id: string; width: number; height: number; ratio: string };

// Sizes the common places expect; the image model is asked for the nearest ratio and the result is cropped to fit.
const SQUARE: Format = { id: 'square', width: 1080, height: 1080, ratio: '1:1' };

export const FORMATS: Format[] = [
  SQUARE,
  { id: 'portrait', width: 1080, height: 1350, ratio: '4:5' },
  { id: 'story', width: 1080, height: 1920, ratio: '9:16' },
  { id: 'wide', width: 1920, height: 1080, ratio: '16:9' },
  { id: 'youtube', width: 1280, height: 720, ratio: '16:9' },
  { id: 'blog', width: 1600, height: 900, ratio: '16:9' },
];

export function requireFormat(id: string): Format {
  return FORMATS.find((format) => format.id === id) ?? SQUARE;
}
