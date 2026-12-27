/**
 * Equipos parejos · Even Teams (ficha v01), prototype of EP-01/I1: who is in,
 * a level for each person that only the organizer sees, and the most even
 * teams there are. Everything happens in this page and nothing is saved yet.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { browserRandom } from './browser/random';
import { AddPeople } from './components/AddPeople';
import { PeopleList } from './components/PeopleList';
import { Teams } from './components/Teams';
import { examplePeople } from './domain/example';
import {
  defaultLevel,
  maxPeople,
  minPeople,
  minTeams,
  teamsAllowed,
  type Level,
  type Person,
} from './domain/people';
import { drawAnother, findSplit, splitKey, type Split } from './domain/split';
import { fill, plural } from './i18n/fill';
import type { labels as Labels } from './i18n/es';
import { chatText } from './summary';

interface AppProps {
  readonly labels: typeof Labels;
}

interface Result {
  readonly split: Split;
  readonly teams: readonly (readonly Person[])[];
  /** Splits already shown, so «Otra combinación» never repeats one. */
  readonly seen: ReadonlySet<string>;
}

type Notice = 'copied' | 'copyFailed' | 'exhausted';

/** Together, under the 600 ms of the product sheet. */
const dealTime = 380;
const dealSpread = 200;

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const places = (root: HTMLElement) =>
  new Map(
    [...root.querySelectorAll<HTMLElement>('[data-person]')].map((element) => [
      element.dataset.person,
      element.getBoundingClientRect(),
    ]),
  );

export default function App({ labels }: AppProps) {
  const [people, setPeople] = useState<readonly Person[]>([]);
  const [example, setExample] = useState(false);
  const [adding, setAdding] = useState(false);
  const [wanted, setWanted] = useState(minTeams);
  const [result, setResult] = useState<Result | null>(null);
  const [showLevels, setShowLevels] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const makeButton = useRef<HTMLButtonElement>(null);
  /** Where every name was before the deal, so it can travel from there. */
  const origins = useRef<ReturnType<typeof places> | null>(null);
  const backToList = useRef(false);

  const mostTeams = teamsAllowed(people.length);
  const count = Math.min(wanted, mostTeams);
  const missing = minPeople - people.length;
  const names = Array.from({ length: count }, (_, i) =>
    fill(labels.teams.name, { number: i + 1 }),
  );

  useLayoutEffect(() => {
    const from = origins.current;
    const app = root.current;
    if (!result || !from || !app) return;
    origins.current = null;
    if (app.getBoundingClientRect().top < 0)
      app.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
    if (reducedMotion()) return;
    // Dealt like cards: one person to each team, then the next one.
    const moving = [...app.querySelectorAll<HTMLElement>('.ep-team ul')]
      .flatMap((team, i) =>
        [...team.querySelectorAll<HTMLElement>('[data-person]')].map(
          (element, turn) => ({ element, order: turn * 10 + i }),
        ),
      )
      .sort((a, b) => a.order - b.order)
      .map(({ element }) => ({
        element,
        to: element.getBoundingClientRect(),
        start: from.get(element.dataset.person),
      }));
    const step = dealSpread / Math.max(1, moving.length - 1);
    moving.forEach(({ element, to, start }, index) => {
      if (!start) return;
      const x = start.left - to.left;
      const y = start.top - to.top;
      if (Math.abs(x) + Math.abs(y) < 1) return;
      element.dataset.moving = '';
      const settle = () => delete element.dataset.moving;
      const travel = element.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        {
          duration: dealTime,
          delay: index * step,
          easing: 'cubic-bezier(0.4, 0, 0.1, 1)',
          fill: 'backwards',
        },
      );
      travel.onfinish = settle;
      travel.oncancel = settle;
    });
    app
      .querySelector('.ep-level__bubble')
      ?.animate(
        [
          { transform: 'translateX(-32%)' },
          { transform: 'translateX(24%)', offset: 0.4 },
          { transform: 'translateX(-8%)', offset: 0.72 },
          { transform: 'none' },
        ],
        { duration: dealTime + dealSpread, easing: 'ease-in-out' },
      );
  }, [result]);

  useEffect(() => {
    if (result || !backToList.current) return;
    backToList.current = false;
    makeButton.current?.focus({ preventScroll: true });
  }, [result]);

  function add(added: readonly string[]) {
    setPeople([
      ...people,
      ...added.map((name) => ({
        id: crypto.randomUUID(),
        name,
        level: defaultLevel as Level,
      })),
    ]);
    setAdding(false);
  }

  function openExample() {
    setPeople(examplePeople);
    setExample(true);
    setWanted(minTeams);
  }

  function leaveExample() {
    setPeople([]);
    setExample(false);
    setAdding(false);
    setResult(null);
    setWanted(minTeams);
  }

  function show(next: Result) {
    if (root.current) origins.current = places(root.current);
    setNotice(null);
    setResult(next);
  }

  function make() {
    if (missing > 0) return;
    const split = findSplit(people, count);
    const teams = split.draw(browserRandom);
    setShowLevels(false);
    show({ split, teams, seen: new Set([splitKey(teams)]) });
  }

  function another(current: Result) {
    const teams = drawAnother(current.split, current.seen, browserRandom);
    if (!teams) {
      setNotice('exhausted');
      return;
    }
    show({
      split: current.split,
      teams,
      seen: new Set([...current.seen, splitKey(teams)]),
    });
  }

  async function copy(current: Result) {
    try {
      await navigator.clipboard.writeText(chatText(current.teams, names));
      setNotice('copied');
    } catch {
      setNotice('copyFailed');
    }
  }

  function back() {
    backToList.current = true;
    setNotice(null);
    setResult(null);
  }

  const exampleBar = example && (
    <div className="ep-example">
      <span>{labels.example.tag}</span>
      <button type="button" className="ep-link" onClick={leaveExample}>
        {labels.example.exit}
      </button>
    </div>
  );

  if (people.length === 0)
    return (
      <div className="ep-app" ref={root}>
        <section className="ep-card ep-start">
          <h2>{labels.add.title}</h2>
          <AddPeople labels={labels} people={people} onAdd={add} />
          <p className="ep-note">{labels.add.next}</p>
          <button
            type="button"
            className="ep-button ep-button--quiet"
            onClick={openExample}
          >
            {labels.add.example}
          </button>
        </section>
      </div>
    );

  if (result)
    return (
      <div className="ep-app" ref={root}>
        {exampleBar}
        <Teams
          labels={labels}
          teams={result.teams}
          names={names}
          gap={result.split.gap}
          showLevels={showLevels}
          heading={heading}
        />
        <div className="ep-actions">
          <button
            type="button"
            className="ep-button"
            onClick={() => void copy(result)}
          >
            {labels.result.copy}
          </button>
          <button
            type="button"
            className="ep-button ep-button--quiet"
            onClick={() => another(result)}
          >
            {labels.result.another}
          </button>
        </div>
        <p className="ep-notice" role="status">
          {notice && labels.result[notice]}
        </p>
        <div className="ep-more">
          <button type="button" className="ep-link" onClick={back}>
            {labels.result.back}
          </button>
          <button
            type="button"
            className="ep-link"
            onClick={() => setShowLevels(!showLevels)}
          >
            {showLevels ? labels.result.hideLevels : labels.result.showLevels}
          </button>
        </div>
      </div>
    );

  return (
    <div className="ep-app" ref={root}>
      {exampleBar}
      <section className="ep-card">
        <header className="ep-list-head">
          <h2>{plural(labels.list.title, people.length)}</h2>
          {people.length < maxPeople && (
            <button
              type="button"
              className="ep-link"
              aria-expanded={adding}
              onClick={() => setAdding(!adding)}
            >
              {adding ? labels.add.cancel : labels.list.add}
            </button>
          )}
          <p className="ep-note">{labels.list.hint}</p>
        </header>
        {adding && <AddPeople labels={labels} people={people} onAdd={add} />}
        <PeopleList
          labels={labels.list}
          people={people}
          onLevel={(id, level) =>
            setPeople(
              people.map((person) =>
                person.id === id ? { ...person, level } : person,
              ),
            )
          }
          onRemove={(id) => {
            const rest = people.filter((person) => person.id !== id);
            setPeople(rest);
            if (rest.length === 0) setExample(false);
          }}
        />
        <div className="ep-foot">
          <div
            className="ep-stepper"
            role="group"
            aria-label={labels.teams.label}
          >
            <button
              type="button"
              aria-label={labels.teams.fewer}
              aria-disabled={count <= minTeams || undefined}
              onClick={() => setWanted(Math.max(minTeams, count - 1))}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10" />
              </svg>
            </button>
            <output aria-live="polite">
              {fill(labels.teams.count, { count })}
            </output>
            <button
              type="button"
              aria-label={labels.teams.more}
              aria-disabled={count >= mostTeams || undefined}
              onClick={() => setWanted(Math.min(mostTeams, count + 1))}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M8 3v10" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            ref={makeButton}
            className="ep-button"
            aria-disabled={missing > 0 || undefined}
            aria-describedby={missing > 0 ? 'ep-missing' : undefined}
            onClick={make}
          >
            {labels.teams.make}
          </button>
          {missing > 0 && (
            <p id="ep-missing" className="ep-note">
              {plural(labels.teams.missing, missing)}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
