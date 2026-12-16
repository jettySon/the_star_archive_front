import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { deckCardPose } from './deck-wheel.mjs';
import { moveDraw, readingModes, shuffleDeck, toggleSelection } from './reading.mjs';
import { CardBack } from './reading-view';
import type { Card, Draw, FortuneOperation, ReadingMode } from './view-model';

type Gesture = { id: number; start: number; offset: number; step: number; moved: boolean };

function cardTransform(x: number, y: number, tilt: number, scale: number) {
  return `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
}

export function DeckView({ initialDraw, mode, operation, locked, onReshuffle, onReveal }: {
  initialDraw: Draw;
  mode: (typeof readingModes)[ReadingMode];
  operation: FortuneOperation;
  locked: boolean;
  onReshuffle?: () => Promise<boolean>;
  onReveal: (positions: number[], cards: Card[]) => void;
}) {
  const [openedAt] = useState(() => new Date());
  const [draw, setDraw] = useState(initialDraw);
  const [motionRequest, setMotionRequest] = useState(0);
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const wheel = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const frame = useRef<number | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const focusAfterMove = useRef(false);
  const motion = useRef<Animation[] | null>(null);
  const dimensions = useRef({ width: 900, height: 360, layer: null as number | null });
  const { cursor, deck, selected, count } = draw;
  const size = deck.length;
  const full = selected.length === count;

  function paint(position: number) {
    const { width, height, layer } = dimensions.current;
    const rounded = Math.round(position);
    for (const [index, el] of cards.current.entries()) {
      if (!el) continue;
      const pose = deckCardPose(index, position, size, width, height);
      el.style.transform = cardTransform(pose.x, pose.y, pose.tilt, pose.scale);
      if (layer !== rounded) {
        const depth = position === rounded ? pose.depth : deckCardPose(index, rounded, size, width, height).depth;
        el.style.setProperty('--card-depth', String(2 + Math.round(depth * 100)));
        el.style.opacity = String(.43 + depth * .57);
      }
    }
    dimensions.current.layer = rounded;
  }

  function clearGesture() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    suppressClick.current = Boolean(gesture.current?.moved);
    gesture.current = null;
    wheel.current?.classList.remove('dragging');
  }

  function front(index: number) {
    const distance = (index - cursor + size) % size;
    return distance <= 3 || distance >= size - 3;
  }

  function measure() {
    dimensions.current = {
      width: wheel.current?.clientWidth || 900, height: wheel.current?.clientHeight || 360, layer: null,
    };
  }

  useLayoutEffect(() => {
    measure();
    paint(cursor);
    if (focusAfterMove.current) {
      cards.current[cursor]?.focus({ preventScroll: true });
      focusAfterMove.current = false;
    }
    const resize = () => {
      if (gesture.current) clearGesture();
      measure();
      paint(cursor);
      // Complete the current animation before using the new geometry.
      for (const animation of motion.current ?? []) animation.finish();
    };
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (gesture.current) clearGesture();
    };
  }, [cursor, size]);

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reshuffle = motionRequest > 0;
    const announce = () => setAnnouncement('78장을 다시 섞었어요.');
    if (reduce.matches || typeof cards.current[0]?.animate !== 'function') {
      if (reshuffle) announce();
      return;
    }
    const spread = Math.min(135, dimensions.current.width * .25);
    const animations: Animation[] = [];
    motion.current = animations;
    setBusy(true);
    for (const [index, card] of cards.current.entries()) {
      if (!card) continue;
      const layer = index % 14;
      const side = index % 2 ? -1 : 1;
      const pile = cardTransform(layer * .40 - 3, layer * -.48, side * 2, .94);
      const pose = card.style.transform;
      const keyframes = reshuffle ? [
        { transform: pose, offset: 0 },
        { transform: pile, offset: .30 },
        { transform: cardTransform(side * spread, side * 16, side * -21, .92), offset: .48 },
        { transform: cardTransform(-side * spread * .56, -side * 12, side * 13, .92), offset: .63 },
        { transform: pile, offset: .73 },
        { transform: pose, offset: 1 },
      ] : [
        { transform: pile, offset: 0 },
        { transform: pile, offset: .23 },
        { transform: pose, offset: 1 },
      ];
      animations.push(card.animate(keyframes, {
        duration: reshuffle ? 1440 : 1040,
        delay: (index * (reshuffle ? 3 : 5)) % 140,
        easing: 'cubic-bezier(.27,.60,.31,1)',
        fill: 'both',
      }));
    }
    const onMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) for (const animation of animations) animation.finish();
    };
    reduce.addEventListener('change', onMotionChange);
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (motion.current !== animations) return;
      motion.current = null;
      for (const animation of animations) animation.cancel();
      setBusy(false);
      if (reshuffle) announce();
    });
    return () => {
      reduce.removeEventListener('change', onMotionChange);
      if (motion.current !== animations) return;
      motion.current = null;
      for (const animation of animations) animation.cancel();
    };
  }, [motionRequest]);

  function choose(index: number, detail: number) {
    if (operation.pending || locked || motion.current || !front(index) || (suppressClick.current && detail !== 0)) return;
    setDraw(current => {
      const next = { ...current, selected: [...current.selected] };
      return toggleSelection(next, index) ? next : current;
    });
  }

  async function reshuffle() {
    if (operation.pending || locked || motion.current || gesture.current) return;
    if (onReshuffle && !await onReshuffle()) return;
    setDraw(current => ({ ...current, deck: onReshuffle ? current.deck : shuffleDeck(current.deck), selected: [] }));
    setAnnouncement('');
    setMotionRequest(current => current + 1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      choose(cursor, 0);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (motion.current || gesture.current) return;
      const next = { ...draw };
      moveDraw(next, event.key === 'ArrowLeft' ? -1 : 1);
      focusAfterMove.current = true;
      setDraw(next);
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (motion.current || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    gesture.current = {
      id: event.pointerId, start: event.clientX, offset: 0, step: Math.max(42, dimensions.current.width / 11), moved: false,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const delta = active.start - event.clientX;
    if (!active.moved) {
      if (Math.abs(delta) < 10) return;
      active.moved = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.classList.add('dragging');
    }
    active.offset = delta / active.step;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      if (gesture.current === active) paint(cursor + active.offset);
    });
  }

  function endGesture(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    const distance = event.type === 'pointerup' ? (active.start - event.clientX) / active.step : active.offset;
    clearGesture();
    if (!active.moved) return;
    const next = { ...draw };
    moveDraw(next, Math.sign(distance) * Math.round(Math.abs(distance)));
    if (next.cursor === cursor) {
      paint(cursor);
      return;
    }
    const focus = cards.current.indexOf(document.activeElement as HTMLButtonElement);
    if (focus >= 0) {
      const distance = (focus - next.cursor + size) % size;
      focusAfterMove.current = distance > 3 && distance < size - 3;
    }
    setDraw(next);
  }

  return (
    <section className="scene deck" id="deck">
      <header className="deck-heading">
        <time dateTime={openedAt.toISOString()}>{new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(openedAt).replaceAll('-', ' · ')}</time>
        <h1 tabIndex={-1}>{mode.title}</h1>
        <p className="subtle" id="deck-help">{full ? '선택을 마쳤어요. 아래의 달 봉인을 열어보세요.' : <>덱을 좌우로 움직여 마음이 가는 카드 {count}장을 골라보세요.</>}</p>
        <p className="progress" id="progress" role="status">{count}장 중 {selected.length}장 선택</p>
        {count > 1 && <p className="deck-next-role" aria-live="polite">
          {full ? '모든 카드를 골랐어요.' : `다음 카드 · ${mode.roles[selected.length]}`}
        </p>}
      </header>
      <div className="deck-table" data-opening={operation.pending && locked || undefined}>
        <div className="deck-tools">
          <button className="constellation-action" id="shuffle" type="button" aria-describedby="shuffle-help"
            aria-disabled={operation.pending || locked || busy} onClick={reshuffle}>
            <span aria-hidden="true">⟳</span> 다시 섞기
          </button>
        </div>
        <div id="wheel" className="wheel" ref={wheel} tabIndex={0} role="group" aria-label="78장 타로 덱"
          aria-describedby="deck-help deck-keyboard-help" data-moving={busy ? '' : undefined}
          onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={endGesture} onPointerCancel={endGesture} onLostPointerCapture={endGesture}
          onPointerLeave={() => { if (gesture.current && !gesture.current.moved) clearGesture(); }}>
          <div className="deck-inlay" aria-hidden="true" />
          {deck.map((card, index) => {
            const chosen = selected.includes(card);
            return (
              <button key={index} ref={el => { cards.current[index] = el; }} type="button" className="fan-card"
                data-index={index} data-front={front(index) ? '' : undefined} aria-hidden={!front(index)}
                aria-label={`덱의 ${index + 1}번째 카드`} tabIndex={index === cursor ? 0 : -1}
                aria-pressed={chosen} aria-disabled={operation.pending || locked || busy || (!chosen && full)}
                onClick={event => choose(index, event.detail)}>
                <CardBack />
              </button>
            );
          })}
        </div>
        <p id="deck-keyboard-help" className="visually-hidden">방향키로 덱을 돌리고 Enter로 카드를 선택하세요.</p>
        <p id="shuffle-help" className="visually-hidden">다시 섞으면 선택한 카드가 초기화됩니다.</p>
        <p id="shuffle-status" className="visually-hidden" role="status">{announcement}</p>
        <div className="deck-imprint">
          <div id="slots" className="slots" aria-hidden="true">
            {Array.from({ length: count }, (_, index) => (
              <span key={index} className={selected[index] ? 'slot occupied' : 'slot'}>{index + 1}</span>
            ))}
          </div>
          <div className="deck-controls">
            <button className="constellation-action constellation-action--primary" id="reveal" type="button"
              disabled={operation.pending || busy || !full}
              onClick={() => { if (!motion.current && full) onReveal(selected.map(card => deck.indexOf(card) + 1), selected); }}>
              {locked && operation.error ? '해석 다시 요청' : '선택한 카드 열기'}
            </button>
          </div>
        </div>
        {operation.pending && <p className="fortune-feedback" role="status">{locked ? '해석을 불러오는 중이에요.' : '덱을 다시 섞는 중이에요.'}</p>}
        {operation.error && <p className="fortune-feedback" role="alert">{operation.error}</p>}
      </div>
    </section>
  );
}
