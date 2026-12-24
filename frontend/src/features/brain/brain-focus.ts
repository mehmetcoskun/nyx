// What the open screen is about; every id is a note path. Place is where the brain's middle sits on the stage, 0..1.
export type BrainFocus = {
  lit: string[] | null;
  deciding: string | null;
  selected: string | null;
  place: [number, number];
  distance: number | null;
};

export const CENTRE: [number, number] = [0.5, 0.5];
export const RESTING: BrainFocus = { lit: null, deciding: null, selected: null, place: CENTRE, distance: null };
