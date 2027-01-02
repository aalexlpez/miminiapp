/**
 * Equipos parejos · Even Teams (ficha v01): who is in, a level for each person
 * that only the organizer sees, and the most even teams there are. Everything
 * happens in this page; the list stays in this browser (ADR-MMA-033).
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { download, teamsImage } from './browser/image';
import { browserRandom } from './browser/random';
import { forgetRoster, recoverRoster, saveRoster } from './browser/storage';
import { AddPeople } from './components/AddPeople';
import { PeopleList } from './components/PeopleList';
import { Teams } from './components/Teams';
import { UndoBar } from './components/UndoBar';
import { examplePeople } from './domain/example';
import {
  defaultLevel,
  maxPeople,
  minPeople,
  minTeams,
  nameKey,
  teamsAllowed,
  type Person,
} from './domain/people';
import { emptyRoster, type Roster } from './domain/roster';
import { drawAnother, findSplit, splitKey, type Split } from './domain/split';
import { fill, plural } from './i18n/fill';
import type { labels as Labels } from './i18n/es';
import { chatText, toShare } from './summary';

interface AppProps {
  readonly labels: typeof Labels;
}

interface Result {
  readonly split: Split;
  readonly teams: readonly (readonly Person[])[];
  /** Splits already shown, so «Otra combinación» never repeats one. */
  readonly seen: ReadonlySet<string>;
}

interface Undo {
  readonly message: string;
  readonly own: Roster;
  readonly example: Roster | null;
  /** Selector of what gets the focus back after undoing. */
  readonly focus: string;
}

type Notice =
  'copied' | 'copyFailed' | 'exhausted' | 'imageSaved' | 'imageFailed';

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

/** Every name travels from where it was; the bubble settles meanwhile. */
function deal(app: HTMLElement, from: ReturnType<typeof places>) {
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
}

/** Whether the native menu takes an image; if not, it is downloaded. */
const sharesImages = () =>
  typeof navigator.share === 'function' &&
  typeof navigator.canShare === 'function' &&
  navigator.canShare({
    files: [new File(['-'], 'image.png', { type: 'image/png' })],
  });

export default function App({ labels }: AppProps) {
  const [own, setOwn] = useState(emptyRoster);
  /** The example is another list: it never touches the saved one. */
  const [example, setExample] = useState<Roster | null>(null);
  const [storageIssue, setStorageIssue] = useState<'invalid' | 'failed' | null>(
    null,
  );
  const [undo, setUndo] = useState<Undo | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [showLevels, setShowLevels] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [canShare, setCanShare] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Where every name was before the deal, so it can travel from there. */
  const origins = useRef<ReturnType<typeof places> | null>(null);
  const focusNext = useRef<string | null>(null);

  const roster = example ?? own;
  const { people } = roster;
  const mostTeams = teamsAllowed(people.length);
  const count = Math.min(roster.teams, mostTeams);
  const missing = minPeople - people.length;
  const marked = people.filter((person) => person.apart).length;
  const problem =
    missing > 0
      ? plural(labels.teams.missing, missing)
      : marked > count
        ? fill(labels.teams.marks, { marked, count })
        : null;
  const names = Array.from(
    { length: count },
    (_, i) => roster.names[i] || fill(labels.teams.name, { number: i + 1 }),
  );

  // On arrival: the saved list, if there is one, and what the browser can do.
  const arrived = useRef(false);
  const attach = useCallback((node: HTMLDivElement | null) => {
    root.current = node;
    if (!node || arrived.current) return;
    arrived.current = true;
    const found = recoverRoster();
    if (found.kind === 'ok') setOwn(found.roster);
    else if (found.kind === 'invalid') setStorageIssue('invalid');
    else if (found.kind === 'unavailable') setStorageIssue('failed');
    setCanShare(sharesImages());
    node.dataset.ready = 'true';
  }, []);

  useLayoutEffect(() => {
    const from = origins.current;
    const app = root.current;
    if (!result || !from || !app) return;
    origins.current = null;
    if (app.getBoundingClientRect().top < 0)
      app.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
    if (!reducedMotion()) deal(app, from);
  }, [result]);

  // After removing, undoing or going back, the focus lands on what comes
  // next instead of falling to the page.
  useEffect(() => {
    const selector = focusNext.current;
    if (selector === null) return;
    focusNext.current = null;
    root.current
      ?.querySelector<HTMLElement>(selector)
      ?.focus({ preventScroll: true });
  });

  /** Only the person's own list is saved, and only when they change it. */
  function keep(next: Roster) {
    if (saveRoster(next)) setStorageIssue(null);
    else setStorageIssue('failed');
  }

  function update(change: Partial<Roster>) {
    setUndo(null);
    const next = { ...roster, ...change };
    if (example) {
      setExample(next);
      return;
    }
    setOwn(next);
    keep(next);
  }

  const change = (id: string, values: Partial<Person>) =>
    update({
      people: people.map((person) =>
        person.id === id ? { ...person, ...values } : person,
      ),
    });

  function add(written: readonly string[]) {
    update({
      people: [
        ...people,
        ...written.map((name) => ({
          id: crypto.randomUUID(),
          name,
          level: defaultLevel,
          apart: false,
        })),
      ],
    });
    // One name: the field waits for the next one. A list: on to the levels.
    const room = people.length + written.length < maxPeople;
    setAdding(written.length === 1 && room);
    setAdded(written.length);
    if (written.length > 1 || !room) focusNext.current = '[data-list-title]';
  }

  function remove(person: Person) {
    update({ people: people.filter((one) => one !== person) });
    setAdded(0);
    setUndo({
      message: fill(labels.undo.person, { name: person.name }),
      own,
      example,
      focus: `[data-options="${person.id}"]`,
    });
    focusNext.current = '[data-undo]';
  }

  /** The list leaves the browser at once; «Deshacer» writes it again. */
  function erase() {
    setOwn(emptyRoster);
    setStorageIssue(forgetRoster() ? null : 'failed');
    setAdding(false);
    setUndo({
      message: labels.undo.list,
      own,
      example: null,
      focus: '[data-erase]',
    });
    focusNext.current = '[data-undo]';
  }

  function restore({ own: before, example: shown, focus }: Undo) {
    setUndo(null);
    setExample(shown);
    if (!shown) {
      setOwn(before);
      keep(before);
    }
    focusNext.current = focus;
  }

  const expire = useCallback((focused: boolean) => {
    if (focused) focusNext.current = '[data-list-title], textarea';
    setUndo(null);
  }, []);

  function openExample() {
    setUndo(null);
    setAdding(false);
    setExample({ ...emptyRoster, people: examplePeople });
    focusNext.current = '[data-list-title]';
  }

  function leaveExample() {
    setUndo(null);
    setExample(null);
    setAdding(false);
    setResult(null);
    focusNext.current = '[data-list-title], textarea';
  }

  function show(next: Result) {
    if (root.current) origins.current = places(root.current);
    setNotice(null);
    setResult(next);
  }

  function make() {
    if (problem) return;
    const split = findSplit(people, count);
    const teams = split.draw(browserRandom);
    setUndo(null);
    setAdding(false);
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

  function rename(team: number, name: string): boolean {
    const usual = fill(labels.teams.name, { number: team + 1 });
    const chosen = name === usual ? '' : name;
    const others = names.filter((_, i) => i !== team).map(nameKey);
    if (others.includes(nameKey(chosen || usual))) return false;
    if (chosen !== (roster.names[team] ?? '')) {
      setNotice(null);
      update({
        names: Array.from(
          { length: Math.max(roster.names.length, team + 1) },
          (_, i) => (i === team ? chosen : (roster.names[i] ?? '')),
        ),
      });
    }
    return true;
  }

  async function copy(current: Result) {
    try {
      await navigator.clipboard.writeText(
        chatText(toShare(current.teams, names)),
      );
      setNotice('copied');
    } catch {
      setNotice('copyFailed');
    }
  }

  async function sendImage(current: Result) {
    setNotice(null);
    let file: File;
    try {
      file = await teamsImage(toShare(current.teams, names), labels.image);
    } catch {
      setNotice('imageFailed');
      return;
    }
    if (canShare)
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        // Closing the menu changes nothing; without it, the image is saved.
        if (error instanceof DOMException && error.name === 'AbortError')
          return;
      }
    download(file);
    setNotice('imageSaved');
  }

  function back() {
    setNotice(null);
    setResult(null);
    focusNext.current = '[data-make]';
  }

  const undoBar = undo && (
    <UndoBar
      key={undo.message}
      message={undo.message}
      action={labels.undo.action}
      onUndo={() => restore(undo)}
      onExpire={expire}
    />
  );

  const start = (
    <section className="ep-card ep-start">
      {undoBar}
      <h2>{labels.add.title}</h2>
      <AddPeople labels={labels} people={people} onAdd={add} />
      <p className="ep-note">{labels.add.next}</p>
      {!example && (
        <button
          type="button"
          className="ep-button ep-button--quiet"
          onClick={openExample}
        >
          {labels.add.example}
        </button>
      )}
      {storageIssue && (
        <p className="ep-error">{labels.storage[storageIssue]}</p>
      )}
    </section>
  );

  const list = (
    <>
      <section className="ep-card">
        <header className="ep-list-head">
          <h2 data-list-title tabIndex={-1}>
            {plural(labels.list.title, people.length)}
          </h2>
          {people.length < maxPeople && (
            <button
              type="button"
              className="ep-link"
              aria-expanded={adding}
              onClick={() => setAdding(!adding)}
            >
              {adding ? labels.add.close : labels.list.add}
            </button>
          )}
          <p className="ep-note">{labels.list.hint}</p>
          <p className="ep-visually-hidden" role="status">
            {added > 0 && plural(labels.add.done, added)}
          </p>
        </header>
        {adding && (
          <AddPeople
            key={people.length}
            labels={labels}
            people={people}
            onAdd={add}
            focused
          />
        )}
        <PeopleList
          labels={labels.list}
          people={people}
          onLevel={(id, level) => change(id, { level })}
          onApart={(id, apart) => change(id, { apart })}
          onRemove={remove}
        />
        <div className="ep-foot">
          {undoBar}
          <div
            className="ep-stepper"
            role="group"
            aria-label={labels.teams.label}
          >
            <button
              type="button"
              aria-label={labels.teams.fewer}
              aria-disabled={count <= minTeams || undefined}
              onClick={() => {
                if (count > minTeams) update({ teams: count - 1 });
              }}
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
              onClick={() => {
                if (count < mostTeams) update({ teams: count + 1 });
              }}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M8 3v10" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            data-make
            className="ep-button"
            aria-disabled={problem !== null || undefined}
            aria-describedby={problem ? 'ep-problem' : undefined}
            onClick={make}
          >
            {labels.teams.make}
          </button>
          {problem && (
            <p
              id="ep-problem"
              className={missing > 0 ? 'ep-note' : 'ep-error'}
              role="status"
            >
              {problem}
            </p>
          )}
        </div>
      </section>
      {!example && (
        <div className="ep-storage">
          {storageIssue ? (
            <p className="ep-error" role="status">
              {labels.storage[storageIssue]}
            </p>
          ) : (
            <p className="ep-note">{labels.storage.notice}</p>
          )}
          <button type="button" className="ep-link" data-erase onClick={erase}>
            {labels.storage.erase}
          </button>
        </div>
      )}
    </>
  );

  const teams = result && (
    <>
      <Teams
        labels={labels}
        teams={result.teams}
        names={names}
        gap={result.split.gap}
        showLevels={showLevels}
        heading={heading}
        onRename={rename}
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
          onClick={() => void sendImage(result)}
        >
          {canShare ? labels.image.share : labels.image.save}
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
      {notice === 'copyFailed' && (
        <textarea
          readOnly
          className="ep-manual"
          aria-label={labels.result.copyText}
          rows={8}
          value={chatText(toShare(result.teams, names))}
          ref={selectAll}
        />
      )}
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
    </>
  );

  return (
    <div className="ep-app" ref={attach}>
      {example && (
        <div className="ep-example">
          <span>{labels.example.tag}</span>
          <button type="button" className="ep-link" onClick={leaveExample}>
            {labels.example.exit}
          </button>
        </div>
      )}
      {teams ?? (people.length === 0 ? start : list)}
    </div>
  );
}

/** Outside the component, so it runs once and not on every render. */
const selectAll = (node: HTMLTextAreaElement | null) => {
  node?.focus();
  node?.select();
};
