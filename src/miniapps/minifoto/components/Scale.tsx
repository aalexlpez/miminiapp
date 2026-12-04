/**
 * The scale that goes down (experiencia §7.1, §8): the weight as a big number
 * and a bar measured against the limit. Over the limit the bar overflows in
 * coral; once it fits it sits inside with its margin in lime. The number
 * counts down in under 800 ms; only transform and opacity animate.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatBytes } from '../domain/requirement';

export interface ScaleProps {
  readonly locale: string;
  /** The weight shown now, in bytes. */
  readonly bytes: number;
  /** Where the count starts on first show; omitted, it starts settled. */
  readonly from?: number;
  /** The limit in bytes, when there is a valid one. */
  readonly limit?: number;
  readonly label: string;
  readonly limitLabel?: string;
}

const duration = 720;
/** Where the limit sits along the bar. */
const limitAt = 0.72;

function fraction(bytes: number, limit: number | undefined) {
  if (!limit) return 1;
  return Math.min(1, (bytes / limit) * limitAt);
}

const easeOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

function reducedMotion() {
  return (
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function Scale({
  locale,
  bytes,
  from,
  limit,
  label,
  limitLabel,
}: ScaleProps) {
  const [shown, setShown] = useState(from ?? bytes);
  const shownRef = useRef(shown);
  const fill = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const settled = fraction(bytes, limit);
  const over = limit !== undefined && bytes > limit;

  useLayoutEffect(() => {
    const element = fill.current;
    if (!element) return;
    const start = shownRef.current;
    cancelAnimationFrame(frame.current);
    if (start === bytes || reducedMotion()) {
      element.style.transition = 'none';
      element.style.transform = `scaleX(${settled})`;
      shownRef.current = bytes;
      setShown(bytes);
      return;
    }
    // From where it is now to where it settles: the bar by transition,
    // the number frame by frame with the same curve.
    element.style.transition = 'none';
    element.style.transform = `scaleX(${fraction(start, limit)})`;
    void element.offsetWidth;
    element.style.transition = `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`;
    element.style.transform = `scaleX(${settled})`;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const value = start + (bytes - start) * easeOut(t);
      shownRef.current = value;
      setShown(value);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [bytes, limit, settled]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const shownOver = limit !== undefined && shown > limit;
  return (
    <div
      className="mf-scale"
      data-over={shownOver ? '' : undefined}
      data-settled-over={over ? '' : undefined}
    >
      <p className="mf-scale-row">
        <span className="mf-scale-label">{label}</span>
        <span className="mf-scale-number">{formatBytes(shown, locale)}</span>
      </p>
      {limit !== undefined && (
        <div className="mf-bar" aria-hidden="true">
          <span className="mf-bar-fill" ref={fill}>
            <span className="mf-bar-coral" />
            <span className="mf-bar-lime" />
          </span>
          <span className="mf-bar-limit" style={{ left: `${limitAt * 100}%` }}>
            <span>{limitLabel}</span>
          </span>
        </div>
      )}
    </div>
  );
}
