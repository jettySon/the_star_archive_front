import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { DeckView } from './deck-view';
import { HomeView } from './home-view';
import { mountObservatory } from './observatory-controller.mjs';
import { createDraw, readingModes } from './reading.mjs';
import { ChartView, ReadingView } from './reading-view';
import { createPlanetSurfaces } from './surfaces.mjs';
import type { Card, Chart, Draw, Surfaces } from './view-model';

type Scene =
  | { stage: 'birth' }
  | { stage: 'chart'; chart: Chart }
  | { stage: 'deck'; chart: Chart; draw: Draw }
  | { stage: 'reading'; chart: Chart; cards: Card[] };

type DeckData = { cards: Card[]; error: false } | { cards: null; error: boolean };

function isCard(value: unknown): value is Card {
  if (!value || typeof value !== 'object') return false;
  const card = value as Partial<Card>;
  return typeof card.id === 'string' && typeof card.name_ko === 'string' && typeof card.meaning === 'string'
    && Array.isArray(card.symbols) && card.symbols.every(symbol => typeof symbol === 'string');
}

function validateDeck(data: unknown): Card[] {
  if (!Array.isArray(data) || data.length !== 78 || !data.every(isCard)
    || new Set(data.map(card => card.id)).size !== 78) throw new Error('Invalid deck');
  return data;
}

function embeddedDeck(): DeckData {
  const data = document.getElementById('deck-data');
  if (!data) return { cards: null, error: false };
  try {
    return { cards: validateDeck(JSON.parse(data.textContent ?? '')), error: false };
  } catch {
    return { cards: null, error: true };
  }
}

function App({ surfaces }: { surfaces: Surfaces }) {
  const [scene, setScene] = useState<Scene>({ stage: 'birth' });
  const [deck, setDeck] = useState(embeddedDeck);
  const shell = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof mountObservatory> | null>(null);
  const previousStage = useRef<Scene['stage']>('birth');
  const { stage } = scene;

  useLayoutEffect(() => {
    if (!shell.current) return;
    const observatory = mountObservatory(shell.current, surfaces, (chart: Chart) => setScene({ stage: 'chart', chart }));
    controller.current = observatory;
    return () => {
      controller.current = null;
      observatory.dispose();
    };
  }, [surfaces]);

  useEffect(() => {
    if (document.getElementById('deck-data')) return;
    const request = new AbortController();
    fetch('./assets/cards.json', { signal: request.signal }).then(response => {
      if (!response.ok) throw new Error('Deck unavailable');
      return response.json();
    }).then(validateDeck).then(cards => {
      if (!request.signal.aborted) setDeck({ cards, error: false });
    }).catch(() => {
      if (!request.signal.aborted) setDeck({ cards: null, error: true });
    });
    return () => request.abort();
  }, []);

  useLayoutEffect(() => {
    controller.current?.setCardsReady(Boolean(deck.cards));
  }, [deck.cards]);

  useLayoutEffect(() => {
    document.body.dataset.stage = stage;
    const chart = stage === 'birth' ? undefined : scene.chart;
    if (stage === 'birth' && previousStage.current !== 'birth') controller.current?.restart();
    controller.current?.syncStage(stage, chart);
    if (stage !== previousStage.current) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      shell.current?.querySelector<HTMLElement>(`#${stage} h1`)?.focus({ preventScroll: true });
    }
    previousStage.current = stage;
  }, [scene, stage]);

  function startDraw() {
    if (!deck.cards || scene.stage !== 'chart') return;
    const { count } = readingModes[scene.chart.mode];
    const draw = { ...createDraw(deck.cards, count), count, selected: [] };
    setScene({ stage: 'deck', chart: scene.chart, draw });
  }

  return (
    <div ref={shell}>
      <div className="observatory" aria-hidden="true" />
      <canvas id="sky-3d" aria-hidden="true" hidden />
      <canvas id="sky" aria-hidden="true" />
      <div className="archive-frame" aria-hidden="true" />
      <header className="masthead">
        <span className="wordmark"><span className="wordmark-star" aria-hidden="true">✧</span> The Star Archive</span>
        <button type="button" className="constellation-action" id="restart" hidden={stage === 'birth'}
          onClick={() => setScene({ stage: 'birth' })}>처음으로</button>
      </header>
      <main>
        <HomeView hidden={stage !== 'birth'} />
        {scene.stage === 'chart' && <ChartView chart={scene.chart} surfaces={surfaces} onDraw={startDraw} />}
        {scene.stage === 'deck' && (
          <DeckView initialDraw={scene.draw} mode={readingModes[scene.chart.mode]}
            onReveal={cards => setScene({ stage: 'reading', chart: scene.chart, cards })} />
        )}
        {scene.stage === 'reading' && <ReadingView chart={scene.chart} cards={scene.cards} />}
        <p id="load-error" role="alert" hidden={!deck.error}>덱을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>
      </main>
    </div>
  );
}

const host = document.getElementById('app');
if (!host) throw new Error('The Star Archive mount point is missing');
const surfaces = createPlanetSurfaces(document.querySelector('#sun-art'), document.querySelector('#moon-art'));
const root = createRoot(host);
flushSync(() => root.render(<App surfaces={surfaces} />));
