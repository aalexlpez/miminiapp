import { useId, useState } from 'react';
import { levels, type Level, type Person } from '../domain/people';
import { fill } from '../i18n/fill';
import type { labels as Labels } from '../i18n/es';

interface PeopleListProps {
  readonly labels: (typeof Labels)['list'];
  readonly people: readonly Person[];
  readonly onLevel: (id: string, level: Level) => void;
  readonly onApart: (id: string, apart: boolean) => void;
  readonly onRemove: (person: Person) => void;
}

/** Each person with five dots to tap; the name opens their options. */
export function PeopleList({
  labels,
  people,
  onLevel,
  onApart,
  onRemove,
}: PeopleListProps) {
  const [open, setOpen] = useState<string | null>(null);
  const hint = useId();
  // «Opciones de Ana»: what is on screen, with the rest for who listens.
  const [before] = labels.options.split('{name}');
  return (
    <ul className="ep-people">
      {people.map((person) => (
        <li key={person.id}>
          <button
            type="button"
            className="ep-person"
            aria-expanded={open === person.id}
            data-options={person.id}
            onClick={() => setOpen(open === person.id ? null : person.id)}
          >
            <span>
              <span className="ep-visually-hidden">{before?.trim()}</span>{' '}
              <span data-person={person.id}>{person.name}</span>
              {person.apart && <small>{labels.apart}</small>}
            </span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
          <fieldset className="ep-dots">
            <legend className="ep-visually-hidden">
              {fill(labels.level, { name: person.name })}
            </legend>
            {levels.map((level) => (
              <label key={level} data-on={level <= person.level || undefined}>
                <input
                  type="radio"
                  name={`level-${person.id}`}
                  value={level}
                  checked={person.level === level}
                  aria-label={fill(labels.levelValue, { level })}
                  onChange={() => onLevel(person.id, level)}
                />
                <span />
              </label>
            ))}
          </fieldset>
          {open === person.id && (
            <div className="ep-options">
              <label className="ep-check">
                <input
                  type="checkbox"
                  checked={person.apart}
                  aria-describedby={hint}
                  onChange={(event) => onApart(person.id, event.target.checked)}
                />
                <span>{labels.apart}</span>
              </label>
              <p id={hint} className="ep-note">
                {labels.apartHint}
              </p>
              <button
                type="button"
                className="ep-link"
                onClick={() => {
                  setOpen(null);
                  onRemove(person);
                }}
              >
                {labels.remove}
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
