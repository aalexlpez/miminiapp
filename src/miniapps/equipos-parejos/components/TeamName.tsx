import { useId, useState } from 'react';
import { clip, tidy } from '../domain/people';
import { fill } from '../i18n/fill';
import type { labels as Labels } from '../i18n/es';
import { TeamShape } from './TeamShape';

interface TeamNameProps {
  readonly labels: (typeof Labels)['result'];
  readonly index: number;
  readonly name: string;
  /** False when another team already has that name. */
  readonly onRename: (name: string) => boolean;
}

/** The name of a team; tapping it opens a field to change it. */
export function TeamName({ labels, index, name, onRename }: TeamNameProps) {
  const [text, setText] = useState<string | null>(null);
  const [repeated, setRepeated] = useState(false);
  const id = useId();

  function close() {
    setText(null);
    setRepeated(false);
  }

  function commit(value: string) {
    const done = onRename(clip(tidy(value)));
    if (done) close();
    else setRepeated(true);
    return done;
  }

  if (text === null)
    return (
      <h3>
        <button
          type="button"
          aria-label={fill(labels.rename, { name })}
          onClick={() => setText(name)}
        >
          <TeamShape index={index} />
          <span>{name}</span>
          <svg className="ep-pencil" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 13 .6-2.8L10.8 3l2.2 2.2-7.2 7.2Z" />
          </svg>
        </button>
      </h3>
    );
  return (
    <div className="ep-rename">
      <TeamShape index={index} />
      <input
        type="text"
        value={text}
        aria-label={labels.teamName}
        aria-invalid={repeated || undefined}
        aria-describedby={repeated ? `${id}-repeated` : undefined}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        ref={(node) => {
          if (node && document.activeElement !== node && !repeated) {
            node.focus();
            node.select();
          }
        }}
        onChange={(event) => {
          setText(event.target.value);
          setRepeated(false);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') commit(text);
          if (event.key === 'Escape') close();
        }}
        onBlur={() => {
          // Leaving the field keeps the new name; a repeated one is dropped.
          if (!commit(text)) close();
        }}
      />
      {repeated && (
        <p id={`${id}-repeated`} className="ep-error" role="alert">
          {labels.repeated}
        </p>
      )}
    </div>
  );
}
