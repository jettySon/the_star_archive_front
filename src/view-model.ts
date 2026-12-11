import type { createNatalChart, createDraw, currentSky, readingModes } from './reading.mjs';
import type { createPlanetSurfaces } from './surfaces.mjs';

export type ReadingMode = keyof typeof readingModes;
export type Chart = ReturnType<typeof createNatalChart> & {
  mode: ReadingMode;
  birthDay: string;
  birthLocalTime: string | null;
  today: (ReturnType<typeof currentSky> & { observedAt: Date }) | null;
};

export type Card = {
  id: string;
  name_ko: string;
  meaning: string;
  symbols: string[];
};

export type Spread = (typeof readingModes)[ReadingMode]['count'];
export type Draw = Omit<ReturnType<typeof createDraw>, 'deck' | 'selected' | 'count'> & {
  deck: Card[];
  selected: Card[];
  count: Spread;
};

export type Surfaces = ReturnType<typeof createPlanetSurfaces>;
