import { DailyReading } from './daily-view';
import { AnnualReading } from './annual-reading';
import { useMemo, useState } from 'react';
import { DailyReadingLead } from './daily-reading-lead';
import { readingModes } from './reading.mjs';
import { sourceLabels } from './observatory-controller.mjs';
import { observations, layoutMarkers } from './observations.mjs';
import type { Card, Chart, FortuneOperation, FortuneReport } from './view-model';

const readingClock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function CardBack() {
  return (
    <span className="card-back" aria-hidden="true">
      <span className="back-seal">☾<i>✦</i></span>
    </span>
  );
}

// Astronomical signs in a shared 24-unit engraving grid.
const planetSigns: Record<string, string> = {
  태양: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  달: 'M16.8 3.4a9.3 9.3 0 1 0 0 17.2 10.2 10.2 0 0 1 0-17.2Z',
  수성: 'M7 2a5 5 0 0 0 10 0 M17 11a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z M12 16v6m-4-3h8',
  금성: 'M18 8.5a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z M12 14.5V22m-4-4h8',
  화성: 'M15.5 14.5a6.3 6.3 0 1 1-12.6 0 6.3 6.3 0 1 1 12.6 0Z M14 10l7-7m-6 0h6v6',
  목성: 'M4.5 6c1-5 7-4 7 .5 0 3-3 7-7 9h15 M16 3v18',
  토성: 'M7 2v15m-4-12h8 M7 14c4-8 13-7 8 1l-2 3c-2 4 2 5 5 2',
  천왕성: 'M5 3v11m14-11v11 M5 8h14m-7-5v12 M15.5 18.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  해왕성: 'M4 4v5a8 8 0 0 0 16 0V4 M12 2v20m-4-3h8 M2 6l2-3 2 3m12 0 2-3 2 3',
};
function PlanetSign({ name, x = 0, y = 0, size = 22 }: { name: string; x?: number; y?: number; size?: number }) {
  return <svg className="planet-sign" aria-hidden="true" focusable="false" viewBox="0 0 24 24" x={x} y={y} width={size} height={size}>
    <path d={planetSigns[name]} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export function ChartView({ chart, onDraw, operation }: {
  chart: Chart; onDraw: () => void; operation: FortuneOperation;
}) {
  const [current, setCurrent] = useState(false);
  const [selection, select] = useState('태양');
  const today = current ? chart.today : null;
  const from = today?.observedAt ?? chart.observedFrom;
  const until = today?.observedAt ?? chart.observedUntil;
  const rows = useMemo(() => observations(from, until, !today && chart.unknown), [from, until, chart.unknown, today]);
  const selected = rows.find(row => row.name === selection)!;
  const mode = readingModes[chart.mode];
  const sun = today?.currentSun ?? chart.natalSun;
  const moon = today?.currentMoon ?? chart.natalMoon;
  const sourceName = (source: string) => sourceLabels[source as keyof typeof sourceLabels];
  const date = today ? readingClock.format(from) + ' KST' : chart.birthDay + ' · ' + (chart.birthLocalTime ?? '시각 미상') + ' 현지';
  return <section className="scene chart journal" id="chart" aria-labelledby="chart-heading">
    <header className="sky-register">
      <h1 id="chart-heading" tabIndex={-1}>{chart.today ? '두 순간의 하늘' : mode.title}</h1>
      <div className="journal-switch" aria-label="관측 시점">
        <button aria-pressed={!current} onClick={() => setCurrent(false)}>태어난 하늘</button>
        {chart.today && <button aria-pressed={current} onClick={() => setCurrent(true)}>지금 하늘</button>}
      </div>
      <time dateTime={today ? from.toISOString() : chart.birthDay + (chart.birthLocalTime ? 'T' + chart.birthLocalTime : '')}>{date}</time>
    </header>
    <div className="journal-spread" id="chart-legend">
      <div className="journal-figure">
        <svg viewBox="-180 -180 360 360" aria-label="황경 관측판">
          <defs>
            <radialGradient id="plate-glass" cx=".31" cy=".23" r=".83">
              <stop stopColor="#355773"/><stop offset=".48" stopColor="#192f45"/><stop offset="1" stopColor="#081422"/>
            </radialGradient>
            <linearGradient id="plate-rim" x2=".8" y2="1">
              <stop stopColor="#514e49"/><stop offset=".22" stopColor="#dcc8a4"/><stop offset=".48" stopColor="#5c6062"/>
              <stop offset=".75" stopColor="#323638"/><stop offset="1" stopColor="#b59872"/>
            </linearGradient>
          </defs>
          <circle r="171" fill="url(#plate-glass)" stroke="url(#plate-rim)" strokeWidth="6"/>
          {[166,145,117,53].map(r => <circle key={r} r={r} fill="none" stroke="#ae9365" strokeOpacity={r===166?.8:.42}/>)}
          {Array.from({length:180}, (_,i) => <path key={i} transform={`rotate(${2*i})`} d={`M0 -165v${i%15===0?18:i%5===0?9:4}`} stroke="#c2a77c" strokeWidth={i%5===0?1.3:.65}/>)}
          {Array.from({length:12},(_,i) => <text key={i} transform={`rotate(${30*i}) translate(0 -133) rotate(${-30*i})`} textAnchor="middle" fill="#dfcaa4" fontSize="10">{i*30}°</text>)}
          {layoutMarkers(rows).map(({row,x,y,anchorX,anchorY}) => <g key={row.name} className="journal-marker" role="button" tabIndex={0} aria-label={row.name} aria-pressed={row.name===selection}
            onClick={() => select(row.name)} onKeyDown={e => {if(e.key==='Enter'||e.key===' '){e.preventDefault(); select(row.name);}}}>
            <path d={`M${anchorX} ${anchorY}L${x} ${y}`} stroke="#cab68e"/><circle cx={anchorX} cy={anchorY} r="2.5" fill="#f1dab1"/>
            <circle className="marker-face" cx={x} cy={y} r="14"/><circle className="marker-focus" cx={x} cy={y} r="17"/><PlanetSign name={row.name} x={x-10} y={y-10} size={20}/>
          </g>)}
          <text textAnchor="middle" y="-3" fill="#efdbb6" fontSize="19">{selected.name}</text>
          <text textAnchor="middle" y="17" fill="#e0d1b7" fontSize="10">{selected.angle}</text>
        </svg>
        <p>지구 중심 · 황도상의 위치 · 크기·거리 비례 아님</p>
      </div>
      <section className="sky-entry" aria-live="polite" aria-atomic="true">
        <PlanetSign name={selected.name} size={42}/>
        <div><p>{today ? '지금 하늘' : '태어난 하늘'}의 관측 기록</p>
          <h2>{selected.name} <span>{selected.sign}</span></h2>
          <p>{selected.angle} · {(selected.name === '태양' && !today ? !chart.natalSun.sign.endsWith('경계') : selected.used) ? '해석에 사용' : '관측용'}</p>
        </div>
      </section>
      <button className="constellation-action constellation-action--primary chart-draw" onClick={onDraw} disabled={operation.pending}>카드 {mode.count}장 뽑기 <span className="scope-arrow" aria-hidden="true"/></button>
      <div className="journal-list"><h2>천체 관측 일지</h2>
        {rows.map(row => <button key={row.name} aria-pressed={row.name===selection} onClick={() => select(row.name)}>
          <PlanetSign name={row.name}/><strong>{row.name}</strong><span>{row.sign} · {row.angle}</span>
          <small>{(row.name === '태양' && !today ? !chart.natalSun.sign.endsWith('경계') : row.used) ? '해석에 사용' : '관측용'}</small>
        </button>)}
      </div>
    </div>
    <div className="chart-footer">
      <p className="chart-caption">행성은 JPL 표 1 (1800–2050) 근사값입니다. J2000 평균 황도 요소와 지구–달 질량중심의 달 보정을 사용해 관측일 평균 황경(°)으로 환산합니다. 궁 경계에서는 근사 오차로 궁이 달라질 수 있습니다. 태양 · {sourceName(sun.source)}{moon && <> / 달 · {sourceName(moon.source)}</>}.</p>

    </div>
    {operation.pending && <p role="status">카드 덱을 여는 중이에요.</p>}{operation.error && <p role="alert">{operation.error}</p>}
  </section>;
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
      {report?.versions && chart.mode === 'daily' && report.fortuneType === 'DAILY'
        ? <DailyReading report={report} knownTime={!chart.unknown && Boolean(chart.birthLocalTime)} />
        : report?.versions && chart.mode === 'annual' ? <AnnualReading chart={chart} report={report} cardNames={cardNames} /> : report ? <ReadingNotes report={report} cardNames={cardNames} /> : (
        <div className="reading-notes">
          <p className="reading-synthesis" id="reading-unavailable" role="status">상세 해석은 서버에서 실행한 화면에서 볼 수 있어요.</p>
        </div>
      )}
    </section>
  );
}

function ReadingNotes({ report, cardNames }: { report: FortuneReport; cardNames: Map<string, string> }) {
  const roleLabels = new Map(report.cards.map(card => [card.role, card.roleLabel]));

  return (
    <div className="reading-notes">
      <section className="reading-synthesis" aria-labelledby="reading-summary-heading">
        <h2 id="reading-summary-heading">{report.fortuneType === 'DAILY' ? '오늘의 흐름' : '종합 해석'}</h2>
        <div id="reading-lead">
          {report.fortuneType === 'DAILY'
            ? <DailyReadingLead report={report} />
            : <><p>{report.summary.text}</p><p>{report.synthesis.text}</p></>}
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
