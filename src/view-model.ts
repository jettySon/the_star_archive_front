import type { createNatalChart, createDraw, currentSky, readingModes } from './reading.mjs';
import type { createPlanetSurfaces } from './surfaces.mjs';

export type ReadingMode = keyof typeof readingModes;
export type Chart = ReturnType<typeof createNatalChart> & {
  manualProfileFields?:unknown[];
  profileId:string;
  profileAlias:string;
  mode: ReadingMode;
  birthDay: string;
  birthLocalTime: string | null;
  today: (ReturnType<typeof currentSky> & { observedAt: Date }) | null;
};

export type Card = {
  id: string;
  name_ko: string;
};

export type FortuneOperation = { pending: boolean; error: string };

// Display fields from FortuneReadingSnapshot in api/docs/api-contract.yaml.
type FortunePassage = { text: string };
export type RevealedCard = { cardId: string; position: number; orientation: 'UPRIGHT' | 'REVERSED' };
export type FortuneReport = {
  gptReflection?: {passage: string; question: string};
  finalDailyParagraphs?: string[];
  readingId: string;
  fortuneType: string;
  versions?: { knowledge: string; knowledgeSha256: string; templates: string };
  celestial?: { natal: {body: string; sign: string; provenance: string}[] };
  summary: FortunePassage;
  synthesis: FortunePassage;
  cards: {
    role: string;
    roleLabel: string;
    card: RevealedCard;
    symbolism: string;
    roleMeaning: string;
    lifeExample: string;
    celestialConnections: FortunePassage[];
  }[];
  reflections: { role: string; question: string; action: string }[];
  evidence: { id: string; kind: 'TAROT' | 'ASTROLOGY'; text: string }[];
};

export type Spread = (typeof readingModes)[ReadingMode]['count'];
export type Draw = Omit<ReturnType<typeof createDraw>, 'deck' | 'selected' | 'count'> & {
  deck: Card[];
  selected: Card[];
  count: Spread;
};

export type Surfaces = ReturnType<typeof createPlanetSurfaces>;
