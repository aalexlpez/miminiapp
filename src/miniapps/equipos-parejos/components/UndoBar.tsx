import { useEffect, useRef, useState } from 'react';

const lasts = 6_000;

interface UndoBarProps {
  readonly message: string;
  readonly action: string;
  readonly onUndo: () => void;
  /** Time is up; `focused` when the focus was in the bar. */
  readonly onExpire: (focused: boolean) => void;
}

/**
 * «Deshacer» for six seconds, which wait while the keyboard is on it or the
 * pointer over it (WCAG 2.2.1). It takes the focus of what was removed.
 */
export function UndoBar({ message, action, onUndo, onExpire }: UndoBarProps) {
  const box = useRef<HTMLDivElement>(null);
  const left = useRef(lasts);
  const [focus, setFocus] = useState(false);
  const [pointer, setPointer] = useState(false);
  const held = focus || pointer;

  useEffect(() => {
    if (held) return;
    const started = Date.now();
    const timer = window.setTimeout(
      () => onExpire(box.current?.contains(document.activeElement) ?? false),
      left.current,
    );
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(0, left.current - (Date.now() - started));
    };
  }, [held, onExpire]);

  return (
    <div
      ref={box}
      className="ep-undo"
      onFocus={(event) => setFocus(event.target.matches(':focus-visible'))}
      onBlur={() => setFocus(false)}
      onPointerEnter={(event) => setPointer(event.pointerType === 'mouse')}
      onPointerLeave={() => setPointer(false)}
    >
      <span role="status">{message}</span>
      <button type="button" className="ep-link" data-undo onClick={onUndo}>
        {action}
      </button>
    </div>
  );
}
