/** EP-A05: what is saved, read back, expired or discarded. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetRoster, recoverRoster, saveRoster } from '../browser/storage';
import { examplePeople } from '../domain/example';
import { clip, nameLength, readList, tidy } from '../domain/people';
import {
  maxAgeMilliseconds,
  readStored,
  storageKey,
  toStored,
  type Roster,
} from '../domain/roster';

const roster: Roster = {
  people: examplePeople,
  teams: 3,
  names: ['', 'Los de azul'],
};
const now = 1_800_000_000_000;
const day = 24 * 60 * 60 * 1000;

describe('reading what was saved', () => {
  const stored = JSON.parse(JSON.stringify(toStored(roster, now))) as {
    roster: Record<string, unknown> & { people: Record<string, unknown>[] };
  } & Record<string, unknown>;

  it('gives back the same list for 90 days, and not after', () => {
    expect(readStored(stored, now)).toEqual({ kind: 'ok', roster });
    expect(readStored(stored, now + maxAgeMilliseconds).kind).toBe('ok');
    expect(readStored(stored, now + maxAgeMilliseconds + 1)).toEqual({
      kind: 'expired',
    });
    // A clock set back would make it last forever.
    expect(readStored(stored, now - 2 * day)).toEqual({ kind: 'invalid' });
  });

  const people = stored.roster.people;
  const withPeople = (list: unknown) => ({
    ...stored,
    roster: { ...stored.roster, people: list },
  });
  const [first = {}, ...rest] = people;
  it.each([
    ['nothing', null],
    ['another version', { ...stored, version: 2 }],
    ['an extra field', { ...stored, extra: 1 }],
    ['no date', { ...stored, changedAt: '2026' }],
    ['a level out of range', withPeople([{ ...first, level: 6 }, ...rest])],
    ['a mark that is not one', withPeople([{ ...first, apart: 1 }, ...rest])],
    ['an empty name', withPeople([{ ...first, name: '' }, ...rest])],
    ['a long name', withPeople([{ ...first, name: 'x'.repeat(25) }])],
    ['a name with a break', withPeople([{ ...first, name: 'A\nB' }])],
    ['the same person twice', withPeople([first, first])],
    ['the same name twice', withPeople([first, { ...first, id: 'other' }])],
    ['too many people', withPeople(Array.from({ length: 31 }, () => first))],
    ['seven teams', { ...stored, roster: { ...stored.roster, teams: 7 } }],
    ['a team name', { ...stored, roster: { ...stored.roster, names: [3] } }],
  ])('discards %s', (_, value) => {
    expect(readStored(value, now)).toEqual({ kind: 'invalid' });
  });

  it('keeps any name that can be written', () => {
    const pieces =
      'a Ñ é 1 9 . , - ) : ( ’ ñ\u0303 👩‍👩‍👧 ⚽ 🇲🇽 1️⃣ \u200b \u202e \t'.split(' ');
    for (let seed = 0; seed < 3000; seed += 1) {
      const text = Array.from(
        { length: 2 + (seed % 9) },
        (_, i) => pieces[(seed * 7 + i * i * 13 + (seed >> 3)) % pieces.length],
      ).join(seed % 2 ? ' ' : '');
      for (const name of [...readList(`x\n${text}`), clip(tidy(text))]) {
        if (name === '') continue;
        expect(tidy(name)).toBe(name);
        if (nameLength(name) > 24) continue;
        const read = readStored(
          toStored(
            {
              people: [{ id: 'a', name, level: 1, apart: true }],
              teams: 2,
              names: [name],
            },
            now,
          ),
          now,
        );
        expect(read.kind).toBe('ok');
      }
    }
  });
});

describe('the browser storage', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => kept.set(key, value),
        removeItem: (key: string) => kept.delete(key),
        kept,
      },
    });
  });
  const kept = () =>
    (window.localStorage as unknown as { kept: Map<string, string> }).kept;

  it('writes one key, and removes it with the last person', () => {
    expect(recoverRoster(now)).toEqual({ kind: 'none' });
    expect(saveRoster(roster, now)).toBe(true);
    expect([...kept().keys()]).toEqual([storageKey]);
    expect(recoverRoster(now + day)).toEqual({ kind: 'ok', roster });
    expect(saveRoster({ ...roster, people: [] }, now)).toBe(true);
    expect(kept().size).toBe(0);
  });

  it('removes what is old or broken, and forgets on request', () => {
    saveRoster(roster, now);
    expect(recoverRoster(now + 91 * day)).toEqual({ kind: 'expired' });
    expect(kept().size).toBe(0);
    kept().set(storageKey, '{broken');
    expect(recoverRoster(now)).toEqual({ kind: 'invalid' });
    expect(kept().size).toBe(0);
    saveRoster(roster, now);
    expect(forgetRoster()).toBe(true);
    expect(kept().size).toBe(0);
  });

  it('says when the browser does not allow it', () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
    expect(recoverRoster()).toEqual({ kind: 'unavailable' });
    expect(saveRoster(roster)).toBe(false);
    expect(forgetRoster()).toBe(false);
  });
});
