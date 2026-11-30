import { useEffect, useRef } from 'react';
import type { RecipeLabels } from './copy';
import dialogStyles from './dialogs.css?inline';
import {
  visualMeasureInstruction,
  VisualMeasureDrawing,
  type VisualMeasure,
} from './VisualMeasure';

export function DialogStyles() {
  return <style>{dialogStyles}</style>;
}

export function VisualMeasureDialog({
  name,
  measure,
  exact,
  practical,
  words,
  opener,
  onClose,
}: {
  name: string;
  measure: VisualMeasure;
  exact: string;
  practical: string | null;
  words: RecipeLabels['visualMeasure'];
  opener: HTMLButtonElement;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    opener.focus({ preventScroll: true });
    element.showModal();
    return () => element.close();
  }, [opener]);

  return (
    <dialog
      ref={dialog}
      className="rm-portion-dialog rm-panel"
      aria-labelledby="rm-portion-title"
      aria-describedby="rm-portion-instruction"
      onClose={() => {
        opener.focus({ preventScroll: true });
        onClose();
      }}
    >
      <DialogStyles />
      <div className="rm-portion-heading">
        <h3 id="rm-portion-title">{name}</h3>
        <button
          className="rm-press"
          type="button"
          onClick={() => dialog.current?.close()}
        >
          <span>{words.close}</span>
        </button>
      </div>
      <p id="rm-portion-instruction">
        {practical && (
          <>
            <strong>{practical}.</strong>{' '}
          </>
        )}
        {visualMeasureInstruction(measure, words)}
      </p>
      <figure className="rm-portion-figure">
        <VisualMeasureDrawing measure={measure} />
        <figcaption>
          <span className="rm-portion-use">{words.use}</span>
          <span>{words.left}</span>
        </figcaption>
      </figure>
      <p>{words.estimate}</p>
      <details className="rm-exact">
        <summary>{words.exact}</summary>
        <p>
          {exact} · {name}
        </p>
      </details>
    </dialog>
  );
}
