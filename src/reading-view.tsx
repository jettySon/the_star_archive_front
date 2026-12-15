import { useLayoutEffect, useRef, useState } from 'react';
import { readingModes } from './reading.mjs';
import { sourceLabels } from './observatory-controller.mjs';
import { paintSkyPlate } from './sky-plates.mjs';
import type { Card, Chart, FortuneOperation, FortuneReport, Surfaces } from './view-model';

const readingClock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function placements(sun: Chart['natalSun'], moon: Chart['natalMoon']) {
  return [`태양 · ${sun.sign}`, ...(moon ? [`달 · ${moon.sign}`] : [])];
}

export function CardBack() {
  return (
    <span className="card-back" aria-hidden="true">
      <span className="back-seal">☾<i>✦</i></span>
    </span>
  );
}

function SkyPlate({ kind, title, time, date, sun, moon, surfaces }: {
  kind: 'natal' | 'today';
  title: string;
  time: string;
  date: string;
  sun: Chart['natalSun'];
  moon: Chart['natalMoon'];
  surfaces: Surfaces;
}) {
  const map = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = map.current;
    if (!canvas) return;
    const redraw = () => paintSkyPlate(canvas, surfaces, sun, moon, kind === 'today');
    redraw();
    return surfaces.onLoad(redraw);
  }, [sun, moon, surfaces, kind]);

  return (
    <article className={`sky-plate sky-plate--${kind === 'natal' ? 'birth' : 'today'}`} aria-labelledby={`${kind}-plate-title`}>
      <i className="sapphire-setting plate-jewel" aria-hidden="true" />
      <header className="sky-plate-header">
        <h2 id={`${kind}-plate-title`}>{title}</h2>
        <time id={`${kind}-plate-date`} dateTime={time}>{date}</time>
      </header>
      <div className="sky-plate-art" aria-hidden="true">
        <canvas id={`${kind}-plate-map`} ref={map} width={840} height={520} />
      </div>
      <div className="sky-plate-notes">
        <p className="sky-plate-bodies" id={`${kind}-plate-bodies`}>
          {placements(sun, moon).map(text => <span key={text}>{text}</span>)}
        </p>
      </div>
    </article>
  );
}

export function ChartView({ chart, surfaces, onDraw, operation }: {
  chart: Chart; surfaces: Surfaces; onDraw: () => void; operation: FortuneOperation;
}) {
  const { birthDay, birthLocalTime, today } = chart;
  const mode = readingModes[chart.mode];
  const [year, month, day] = birthDay.split('-').map(Number);
  const localDate = `${year}년 ${month}월 ${day}일`;
  const source = chart.natalMoon?.source ?? chart.natalSun.source;
  return (
    <section className={today ? 'scene chart' : 'scene chart chart--natal'} id="chart" aria-labelledby="chart-heading">
      <h1 id="chart-heading" tabIndex={-1}>{today ? '두 순간의 하늘' : mode.title}</h1>
      <div className="chart-legend" id="chart-legend">
        <SkyPlate kind="natal" title="태어난 날"
          time={birthLocalTime ? `${birthDay}T${birthLocalTime}` : birthDay}
          date={birthLocalTime ? `${localDate} · ${birthLocalTime} 현지 시각` : localDate}
          sun={chart.natalSun} moon={chart.natalMoon} surfaces={surfaces} />
        {today && <SkyPlate kind="today" title="오늘의 하늘" time={today.observedAt.toISOString()} date={`${readingClock.format(today.observedAt)} KST`}
          sun={today.currentSun} moon={today.currentMoon} surfaces={surfaces} />}
      </div>
      <div className="chart-footer">
        <p className="chart-caption" id="chart-caption">
          지구 중심 황경 · 출생 자료 {sourceLabels[source as keyof typeof sourceLabels]}
        </p>
        <button className="constellation-action chart-draw" type="button" onClick={onDraw} disabled={operation.pending}>
          카드 {mode.count}장 뽑기 <span className="scope-arrow" aria-hidden="true" />
        </button>
      </div>
      {operation.pending && <p className="fortune-feedback" role="status">카드 덱을 여는 중이에요.</p>}
      {operation.error && <p className="fortune-feedback" role="alert">{operation.error}</p>}
    </section>
  );
}

function ReadingCardFrame({ name, face, reversed }: { name: string; face?: string; reversed: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={`reading-card-frame${loaded ? ' reading-card-frame--loaded' : ''}`}>
      <span>{name}</span>
      {face && <img src={`./assets/art/${face}.webp`} alt="" width={480} height={720}
        className={reversed ? 'reading-card-art reading-card-art--reversed' : 'reading-card-art'}
        decoding="async" onLoad={() => setLoaded(true)} onError={() => setLoaded(false)} />}
    </div>
  );
}

export function ReadingView({ chart, cards, report }: { chart: Chart; cards: Card[]; report: FortuneReport | null }) {
  const mode = readingModes[chart.mode];
  const datedTitle = /^(\d{4}) (.+)$/.exec(mode.title);
  const cardNames = new Map(cards.map(card => [card.id, card.name_ko]));
  const spread = report
    ? report.cards.map(({ roleLabel, card }) => ({
        reversed: card.orientation === 'REVERSED', id: card.cardId, name: cardNames.get(card.cardId) ?? card.cardId,
        roleLabel: card.orientation === 'REVERSED' ? `${roleLabel} · 역방향` : roleLabel,
      }))
    : cards.map((card, index) => ({ reversed: false, id: card.id, name: card.name_ko, roleLabel: mode.roles[index] }));

  return (
    <section className="scene reading" id="reading" aria-labelledby="reading-title">
      <div className="reading-edge reading-edge--left" aria-hidden="true" />
      <div className="reading-edge reading-edge--right" aria-hidden="true" />
      <header className="reading-hero">
        <h1 id="reading-title" tabIndex={-1}>
          {datedTitle ? <><span className="reading-title-year">{datedTitle[1]}</span>{' '}{datedTitle[2]}</> : mode.title}
        </h1>
        <ol className="reading-spread" aria-label="뽑은 카드">
          {spread.map((card, index) => (
            <li className="reading-spread-card" key={card.id} style={{ animationDelay: `${80 + index * 150}ms` }}>
              <ReadingCardFrame name={card.name} reversed={card.reversed}
                face={report && cardNames.has(card.id) ? card.id : undefined} />
              <p>{card.roleLabel}</p>
            </li>
          ))}
        </ol>
      </header>
      {report ? <ReadingNotes report={report} cardNames={cardNames} /> : (
        <div className="reading-notes">
          <p className="reading-synthesis" id="reading-unavailable" role="status">상세 해석은 서버에서 실행한 화면에서 볼 수 있어요.</p>
        </div>
      )}
    </section>
  );
}

function ReadingNotes({ report, cardNames }: { report: FortuneReport; cardNames: Map<string, string> }) {
  const daily = (report as FortuneReport & {finalDailyParagraphs?:string[]}).finalDailyParagraphs;
  const paragraphs = report.fortuneType==='DAILY' && daily?.length ? daily : [report.summary.text, report.synthesis.text];
  const roleLabels = new Map(report.cards.map(card => [card.role, card.roleLabel]));

  return (
    <div className="reading-notes">
      <section className="reading-synthesis" aria-labelledby="reading-summary-heading">
        <h2 id="reading-summary-heading">종합 해석</h2>
        <div id="reading-lead">
          {paragraphs.map((paragraph,index)=><p key={index}>{paragraph}</p>)}
        </div>
      </section>
      <section className="reading-card-notes" aria-labelledby="reading-cards-heading">
        <h2 id="reading-cards-heading">카드별 해석</h2>
        <ol className="reading-entries">
          {report.cards.map(detail => (
            <li className="reading-entry" key={detail.role}>
              <div>
                <p className="reading-entry-role">{detail.roleLabel}</p>
                <h3>{cardNames.get(detail.card.cardId) ?? detail.card.cardId}</h3>
              </div>
              <div className="reading-entry-copy">
                <p>{detail.roleMeaning}</p>
                {detail.symbolism && <p className="reading-symbols">{detail.symbolism}</p>}
                {detail.lifeExample && <p>{detail.lifeExample}</p>}
                {detail.celestialConnections.map(({ text }, index) => <p key={index}>{text}</p>)}
              </div>
            </li>
          ))}
        </ol>
      </section>
      {report.reflections.length > 0 && (
        <section className="reading-reflection" aria-labelledby="reflection-heading">
          <h2 id="reflection-heading">성찰 질문</h2>
          <dl>
            {report.reflections.map(({ role, question, action }) => (
              <div className="reading-reflection-item" key={role}>
                <dt>{roleLabels.get(role) ?? role}</dt>
                <dd>{question}</dd>
                {action && <dd>{action}</dd>}
              </div>
            ))}
          </dl>
        </section>
      )}
      {report.evidence.length > 0 && (
        <details className="reading-evidence" id="reading-evidence">
          <summary>리딩의 근거</summary>
          <dl id="reading-reasons">
            {report.evidence.map(({ id, kind, text }) => (
              <div key={id}><dt>{kind === 'ASTROLOGY' ? '천체 근거' : '카드 근거'}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
