import {openDaily,confirmDaily} from './guest-daily';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { DeckView } from './deck-view';
import { FortuneSessionMissing, openFortuneSession, requestFortuneReport } from './fortune-api';
import { HomeView } from './home-view';
import { mountObservatory } from './observatory-controller.mjs';
import { createDraw, readingModes } from './reading.mjs';
import { ChartView, ReadingView } from './reading-view';
import { createPlanetSurfaces } from './surfaces.mjs';
import type { Card, Chart, Draw, FortuneReport, Surfaces } from './view-model';

type Scene =
  | { stage: 'birth' }
  | { stage: 'chart'; chart: Chart }
  | { stage: 'deck'; chart: Chart; draw: Draw; sessionId: string | null; submissionId?: string }
  | { stage: 'reading'; chart: Chart; cards: Card[]; report: FortuneReport | null };

type DeckData = { cards: Card[]; error: false } | { cards: null; error: boolean };

function isCard(value: unknown): value is Card {
  if (!value || typeof value !== 'object') return false;
  const card = value as Partial<Card>;
  return typeof card.id === 'string' && typeof card.name_ko === 'string';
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
  const apiRequest = useRef<AbortController | null>(null);
  const [operation, setOperation] = useState({ pending: false, error: '' });
  const standalone = Boolean(document.getElementById('deck-data'));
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

  async function runRequest(action: (signal: AbortSignal) => Promise<void>) {
    if (apiRequest.current) return false;
    const request = new AbortController();
    apiRequest.current = request;
    setOperation({ pending: true, error: '' });
    try {
      await action(request.signal);
      return !request.signal.aborted;
    } catch (failure) {
      if (!request.signal.aborted) {
        setOperation({
          pending: false,
          error: failure instanceof Error && !(failure instanceof TypeError)
            ? failure.message : '운세 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
        });
      }
      return false;
    } finally {
      if (apiRequest.current === request) {
        apiRequest.current = null;
        setOperation(current => ({ ...current, pending: false }));
      }
    }
  }

  function restart() {
    apiRequest.current?.abort();
    apiRequest.current = null;
    setOperation({ pending: false, error: '' });
    setScene({ stage: 'birth' });
  }

  function startDraw() {
    if (!deck.cards || scene.stage !== 'chart') return;
    const { chart } = scene;
    const { count } = readingModes[chart.mode];
    const cards = deck.cards;
    if (standalone) {
      setScene({ stage: 'deck', chart, draw: { ...createDraw(cards, count), count, selected: [] }, sessionId: null });
      return;
    }
    if (chart.natalSun.sign.endsWith('경계')) {
      setOperation({ pending: false, error: '태양 별자리를 확정하려면 출생 시각이 필요해요. 처음으로 돌아가 입력해 주세요.' });
      return;
    }
    void runRequest(async signal => {
      let session;
      if(chart.mode==='daily'){
        const opened=await openDaily(chart,signal);
        if(opened.report){
          const report=opened.report;
          if(!signal.aborted)setScene({stage:'reading',chart,cards,report});return;
        }
        session=opened.draw;
      }else session=await openFortuneSession(chart.mode, count, signal);
      if (!signal.aborted) {
        setScene({
          stage: 'deck', chart, sessionId: session.sessionId,
          draw: { deck: cards, count, selected: [], cursor: 0 },
        });
      }
    });
  }

  function renewDraw() {
    if (scene.stage !== 'deck' || scene.submissionId) return Promise.resolve(false);
    return runRequest(async signal => {
      const opened=scene.chart.mode==='daily'?await openDaily(scene.chart,signal):null;
      if(opened?.report){if(!signal.aborted)setScene({stage:'reading',chart:scene.chart,cards:deck.cards!,report:opened.report});return;}
      const session=opened?.draw ?? await openFortuneSession(scene.chart.mode, scene.draw.count, signal);
      if (!signal.aborted) setScene({ ...scene, sessionId: session.sessionId });
    });
  }

  function revealDraw(positions: number[], offlineCards: Card[]) {
    if (scene.stage !== 'deck' || !deck.cards || apiRequest.current) return;
    if (!scene.sessionId) {
      setScene({ stage: 'reading', chart: scene.chart, cards: offlineCards, report: null });
      return;
    }
    const { chart, draw, sessionId } = scene;
    const cards = deck.cards;
    const requestId = scene.submissionId ?? crypto.randomUUID();
    setScene({ ...scene, submissionId: requestId });
    void runRequest(async signal => {
      let report: FortuneReport;
      try {
        report = chart.mode==='daily' ? await confirmDaily(chart.profileId,chart,sessionId,positions[0],signal)
          : await requestFortuneReport(chart, sessionId, positions, requestId, signal);
      } catch (failure) {
        if (!(failure instanceof FortuneSessionMissing) || signal.aborted) throw failure;
        // The faces are still hidden. Reapply the chosen positions to a new server deck.
        const replacement = await openFortuneSession(chart.mode, draw.count, signal);
        if (signal.aborted) return;
        const replacementRequestId = crypto.randomUUID();
        setScene({ ...scene, sessionId: replacement.sessionId, submissionId: replacementRequestId });
        report = await requestFortuneReport(chart, replacement.sessionId, positions, replacementRequestId, signal);
      }
      if (!signal.aborted) setScene({ stage: 'reading', chart, cards, report });
    });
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
          onClick={restart}>처음으로</button>
      </header>
      <main>
        {scene.stage!=='birth' && scene.chart.profileAlias && <p>{scene.chart.profileAlias}</p>}
        <HomeView hidden={stage !== 'birth'} />
        {scene.stage === 'chart' && (
          <ChartView chart={scene.chart} surfaces={surfaces} onDraw={startDraw} operation={operation} />
        )}
        {scene.stage === 'deck' && (
          <DeckView initialDraw={scene.draw} mode={readingModes[scene.chart.mode]}
            operation={operation} locked={Boolean(scene.submissionId)}
            onReshuffle={scene.sessionId ? renewDraw : undefined} onReveal={revealDraw} />
        )}
        {scene.stage === 'reading' && <ReadingView chart={scene.chart} cards={scene.cards} report={scene.report} />}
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
