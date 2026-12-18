/**
 * The tangle becoming the fewest payments (ficha v02, «Movimiento»). Only
 * opacity and transform move, in about 400 ms; with reduced motion the
 * result shows directly. The list next to it is the accessible version.
 */
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { Person } from '../domain/accounts';
import type { Transfer } from '../domain/split';

const width = 400;
const height = 300;
const radius = 17;
/** Past this many people the names collide; the list keeps them. */
const namedUpTo = 8;

interface Point {
  readonly x: number;
  readonly y: number;
}

function place(count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: width / 2 + 150 * Math.cos(angle),
      y: height / 2 + 108 * Math.sin(angle),
    };
  });
}

/** A gentle curve that keeps the two directions between a pair apart. */
function arrowPath(from: Point, to: Point, gap: number): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const start = { x: from.x + ux * gap, y: from.y + uy * gap };
  const end = { x: to.x - ux * gap, y: to.y - uy * gap };
  const bend = Math.min(22, length / 6);
  const control = {
    x: (start.x + end.x) / 2 - uy * bend,
    y: (start.y + end.y) / 2 + ux * bend,
  };
  const round = (value: number) => Math.round(value * 10) / 10;
  return `M${round(start.x)} ${round(start.y)}Q${round(control.x)} ${round(control.y)} ${round(end.x)} ${round(end.y)}`;
}

/**
 * What a person sees as one character: an emoji with its joiners or a letter
 * with its accent. Cutting by code units split «😀» in two (CC-02).
 */
function characters(text: string): string[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    return [...segmenter.segment(text)].map((part) => part.segment);
  }
  return [...text];
}

function initials(name: string): string {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .map((part) => characters(part)[0] ?? '');
  return letters.slice(0, 2).join('').toLocaleUpperCase();
}

/** Up to twelve characters; a longer name keeps eleven and «…». */
function shortName(name: string): string {
  const all = characters(name);
  return all.length > 12 ? `${all.slice(0, 11).join('')}…` : name;
}

export interface PaymentsMapProps {
  readonly people: readonly Person[];
  readonly raw: readonly Transfer[];
  readonly minimal: readonly Transfer[];
  /** A new key replays the move from the tangle. */
  readonly replay: string;
}

const reduced = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function PaymentsMap({
  people,
  raw,
  minimal,
  replay,
}: PaymentsMapProps) {
  const id = useId().replace(/[^a-zA-Z0-9-]/g, '');
  const box = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState(true);
  // The move plays when the map comes into view, so a phone that reaches the
  // result by scrolling still sees the tangle turn into the fewest payments.
  useLayoutEffect(() => {
    const element = box.current;
    if (reduced() || !element || typeof IntersectionObserver !== 'function') {
      setSettled(true);
      return;
    }
    setSettled(false);
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => setSettled(true));
        });
      },
      { threshold: 0.6 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [replay]);
  const points = place(people.length);
  const at = new Map(
    people.map((person, index) => [person.id, points[index]!]),
  );
  const draw = (transfers: readonly Transfer[]) =>
    transfers.flatMap((transfer) => {
      const from = at.get(transfer.from);
      const to = at.get(transfer.to);
      return from && to
        ? [
            {
              key: `${transfer.from}>${transfer.to}`,
              d: arrowPath(from, to, radius + 4),
            },
          ]
        : [];
    });
  return (
    <div
      ref={box}
      className={`cc-map${settled ? ' is-settled' : ''}`}
      aria-hidden="true"
    >
      <svg viewBox={`0 0 ${width} ${height}`} focusable="false">
        <defs>
          <marker
            id={`${id}-raw`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M0 0 10 5 0 10z" className="cc-map__head-raw" />
          </marker>
          <marker
            id={`${id}-min`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4"
            markerHeight="4"
            orient="auto-start-reverse"
          >
            <path d="M0 0 10 5 0 10z" className="cc-map__head-min" />
          </marker>
        </defs>
        <g className="cc-map__raw">
          {draw(raw).map((arrow) => (
            <path key={arrow.key} d={arrow.d} markerEnd={`url(#${id}-raw)`} />
          ))}
        </g>
        <g className="cc-map__min">
          {draw(minimal).map((arrow) => (
            <path key={arrow.key} d={arrow.d} markerEnd={`url(#${id}-min)`} />
          ))}
        </g>
        <g className="cc-map__people">
          {people.map((person, index) => {
            const point = points[index]!;
            const below = point.y >= height / 2;
            return (
              <g
                key={person.id}
                transform={`translate(${Math.round(point.x)} ${Math.round(point.y)})`}
              >
                <circle r={radius} />
                <text className="cc-map__initials" dy="0.35em">
                  {initials(person.name)}
                </text>
                {people.length <= namedUpTo && (
                  <text
                    className="cc-map__name"
                    dy={below ? radius + 15 : -radius - 7}
                  >
                    {shortName(person.name)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
