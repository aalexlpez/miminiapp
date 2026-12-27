import { useId, useState, type SubmitEvent } from 'react';
import {
  maxNameLength,
  maxPeople,
  readNames,
  tidy,
  type Person,
} from '../domain/people';
import { fill, plural } from '../i18n/fill';
import type { labels as Labels } from '../i18n/es';

interface AddPeopleProps {
  readonly labels: typeof Labels;
  readonly people: readonly Person[];
  readonly onAdd: (names: readonly string[]) => void;
  /** Opened by the person, or kept open to write one name after another. */
  readonly focused?: boolean;
}

/** Outside the component, so it runs once and not on every render. */
const focusOnce = (node: HTMLTextAreaElement | null) => {
  node?.focus({ preventScroll: true });
};

/**
 * One field for a single name or a whole pasted list. What was understood is
 * shown before it is added.
 */
export function AddPeople({ labels, people, onAdd, focused }: AddPeopleProps) {
  const [text, setText] = useState('');
  const id = useId();
  const reading = readNames(text, people);
  const count = reading.names.length;
  const { add } = labels;
  const problems = [
    reading.repeated.length > 0 &&
      fill(add.repeated, { names: reading.repeated.join(', ') }),
    reading.long.length > 0 &&
      fill(add.long, {
        max: maxNameLength,
        names: reading.long.join(', '),
      }).replace('….', '…'),
    reading.extra > 0 && fill(add.full, { max: maxPeople }),
  ].filter((problem) => problem !== false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (count === 0) return;
    onAdd(reading.names);
    setText('');
  }

  return (
    <form className="ep-add" onSubmit={submit}>
      <label htmlFor={`${id}-names`}>{add.hint}</label>
      <textarea
        id={`${id}-names`}
        rows={text.includes('\n') ? 6 : 3}
        ref={focused ? focusOnce : undefined}
        value={text}
        placeholder={add.placeholder}
        autoCapitalize="words"
        autoComplete="off"
        spellCheck={false}
        aria-describedby={`${id}-reading`}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // A single name goes in with Enter; a list keeps its line breaks.
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing &&
            !text.includes('\n') &&
            count > 0
          ) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div id={`${id}-reading`} aria-live="polite">
        {(count > 1 || (count === 1 && tidy(text) !== reading.names[0])) && (
          <div className="ep-reading">
            <span className="ep-note">{add.understood}</span>
            <ul>
              {reading.names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        )}
        {problems.map((problem) => (
          <p key={problem} className="ep-error">
            {problem}
          </p>
        ))}
      </div>
      <button
        type="submit"
        className="ep-button"
        aria-disabled={count === 0 || undefined}
      >
        {count === 0 ? add.submit.none : plural(add.submit, count)}
      </button>
    </form>
  );
}
