import { useLayoutEffect, useRef } from 'react';
import { describeDailySky, describeNatalSky, explainFortune, readingModes } from './reading.mjs';
import { sourceLabels } from './observatory-controller.mjs';
import { paintSkyPlate } from './sky-plates.mjs';
import type { Card, Chart, Surfaces } from './view-model';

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

function SkyPlate({ kind, title, time, date, sun, moon, story, surfaces }: {
  kind: 'natal' | 'today';
  title: string;
  time: string;
  date: string;
  sun: Chart['natalSun'];
  moon: Chart['natalMoon'];
  story: string;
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
        <p className="sky-plate-story" id={`${kind}-plate-story`}>{story}</p>
      </div>
    </article>
  );
}

export function ChartView({ chart, surfaces, onDraw }: { chart: Chart; surfaces: Surfaces; onDraw: () => void }) {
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
          sun={chart.natalSun} moon={chart.natalMoon} story={describeNatalSky(chart)} surfaces={surfaces} />
        {today && <SkyPlate kind="today" title="오늘의 하늘" time={today.observedAt.toISOString()} date={`${readingClock.format(today.observedAt)} KST`}
          sun={today.currentSun} moon={today.currentMoon} story={describeDailySky(today)} surfaces={surfaces} />}
      </div>
      <div className="chart-footer">
        <p className="chart-caption" id="chart-caption">
          지구 중심 황경 · 출생 자료 {sourceLabels[source as keyof typeof sourceLabels]}
        </p>
        <button className="constellation-action chart-draw" type="button" onClick={onDraw}>
          카드 {mode.count}장 뽑기 <span className="scope-arrow" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export function ReadingView({ chart, cards }: { chart: Chart; cards: Card[] }) {
  const mode = readingModes[chart.mode];
  const reading = explainFortune(chart, cards);
  const { today } = chart;
  const datedTitle = /^(\d{4}) (.+)$/.exec(mode.title);

  return (
    <section className="scene reading" id="reading" aria-labelledby="reading-title">
      <div className="reading-edge reading-edge--left" aria-hidden="true" />
      <div className="reading-edge reading-edge--right" aria-hidden="true" />
      <header className="reading-hero">
        <h1 id="reading-title" tabIndex={-1}>
          {datedTitle ? <><span className="reading-title-year">{datedTitle[1]}</span>{' '}{datedTitle[2]}</> : mode.title}
        </h1>
        <ol className="reading-spread" aria-label="뽑은 카드">
          {cards.map((card, index) => (
            <li className="reading-spread-card" key={card.id} style={{ animationDelay: `${80 + index * 150}ms` }}>
              <div className="reading-card-frame"><span>{card.name_ko}</span></div>
              <p>{mode.roles[index]}</p>
            </li>
          ))}
        </ol>
      </header>
      <div className="reading-notes">
        <section className="reading-synthesis" aria-labelledby="reading-summary-heading">
          <h2 id="reading-summary-heading">종합 해석</h2>
          <div id="reading-lead">
            {reading.synthesis.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </section>
        <section className="reading-card-notes" aria-labelledby="reading-cards-heading">
          <h2 id="reading-cards-heading">카드별 해석</h2>
          <ol className="reading-entries">
            {cards.map((card, index) => {
              const detail = reading.cardReadings[index];
              return (
                <li className="reading-entry" key={card.id}>
                  <p className="reading-entry-role">{mode.roles[index]}</p>
                  <h3>{card.name_ko}</h3>
                  <p className="reading-entry-text">{detail.text}</p>
                  {card.symbols.length > 0 && <p className="reading-symbols">{card.symbols.join(' · ')}</p>}
                  {detail.question && <p className="reading-entry-question">{detail.question}</p>}
                </li>
              );
            })}
          </ol>
        </section>
        <section className="reading-reflection" aria-labelledby="reflection-heading">
          <h2 id="reflection-heading">{today ? '오늘의 질문' : '성찰 질문'}</h2>
          <p id="reading-question">{reading.question}</p>
        </section>
        <section className="reading-record" aria-labelledby="reading-record-heading">
          <h2 id="reading-record-heading">해석에 참고한 하늘</h2>
          <div id="reading-sky">
            <div className="reading-moment">
              <h3>태어난 날</h3>
              <p>{placements(chart.natalSun, chart.natalMoon).join(' / ')}</p>
            </div>
            {today && (
              <div className="reading-moment">
                <h3>오늘의 하늘</h3>
                <p>{placements(today.currentSun, today.currentMoon).join(' / ')}</p>
                <time dateTime={today.observedAt.toISOString()}>{readingClock.format(today.observedAt)} KST</time>
              </div>
            )}
          </div>
          <details className="reading-evidence" id="reading-evidence">
            <summary>리딩의 근거</summary>
            <dl id="reading-reasons">
              {reading.reasons.map(({ label, text }) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
            </dl>
          </details>
        </section>
      </div>
    </section>
  );
}
