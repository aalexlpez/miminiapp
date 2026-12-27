/** EP-A03 (first cases) and EP-A04: reading a list and what goes to the chat. */
import { describe, expect, it } from 'vitest';
import { examplePeople } from '../domain/example';
import { readList, readNames, teamsAllowed } from '../domain/people';
import { chatText, toShare } from '../summary';

describe('a pasted list', () => {
  it.each([
    ['numbers', '1. Ana\n2. Beto\n3. Carla'],
    ['numbers with other signs', '1- Ana\n2) Beto\n03: Carla'],
    ['bullets', '• Ana\n- Beto\n* Carla'],
    ['emojis', '✅ Ana\n⚽ Beto 👍🏽\n1️⃣ Carla ✔️'],
    ['commas on a single line', 'Ana, Beto,Carla'],
    ['a sentence', 'Ana, Beto y Carla.'],
    ['a sentence in English', 'Ana, Beto, and Carla'],
    ['boxes to tick', '[ ] Ana\n- [x] Beto\n[] Carla'],
    ['blank lines and spaces', '\n  Ana \n\n Beto\t\n   Carla  \n'],
    ['Windows line breaks', 'Ana\r\nBeto\r\nCarla'],
    [
      'a title, a subtitle and empty places',
      'Partido del jueves 8 pm ⚽\nCancha 2\n\n1. Ana\n2. Beto\n3.\nSuplentes:\n1. Carla\n2.',
    ],
    [
      'invisible marks around names',
      '\u200E1. Ana\u200E\n\u2060Beto\nCar\u200Bla',
    ],
  ])('is understood with %s', (_, text) => {
    expect(readList(text)).toEqual(['Ana', 'Beto', 'Carla']);
  });

  it('keeps what belongs to the name', () => {
    expect(readList('Ana María\nJosé Luis O’Brien\nBeto (arquero)')).toEqual([
      'Ana María',
      'José Luis O’Brien',
      'Beto (arquero)',
    ]);
    expect(readList('Ana y Beto')).toEqual(['Ana y Beto']);
  });

  it('takes a first line without a number as one more person', () => {
    expect(readList('Ana\nBeto\n1 Carla')).toEqual(['Ana', 'Beto', 'Carla']);
    expect(readList('Ana\n1. Beto\n2. Carla')).toEqual(['Beto', 'Carla']);
  });

  it('sets aside repeated and long names, and those that do not fit', () => {
    const reading = readNames(
      `ana\nLuz\nluz\n${'x'.repeat(25)}\n${'y'.repeat(24)}`,
      examplePeople,
    );
    expect(reading.names).toEqual(['Luz', 'y'.repeat(24)]);
    expect(reading.repeated).toEqual(['ana', 'luz']);
    expect(reading.long).toEqual([`${'x'.repeat(24)}…`]);
    const many = Array.from({ length: 33 }, (_, i) => `Persona ${i}`);
    expect(readNames(many.join('\n'), [])).toMatchObject({ extra: 3 });
  });

  it('allows two to six teams of two people or more', () => {
    expect([4, 5, 6, 11, 12, 30].map(teamsAllowed)).toEqual([2, 2, 3, 5, 6, 6]);
  });
});

it('the chat text has the teams and no levels or points', () => {
  const teams = [examplePeople.slice(0, 2), examplePeople.slice(2, 4)];
  const shared = toShare(teams, ['Equipo A', 'Equipo B']);
  // Nothing but names can leave the page, for the text and for the image.
  expect(shared).toEqual([
    { name: 'Equipo A', people: ['Ana', 'Beto'] },
    { name: 'Equipo B', people: ['Carla', 'Dani'] },
  ]);
  const text = chatText(shared);
  expect(text).toBe('Equipo A\n- Ana\n- Beto\n\nEquipo B\n- Carla\n- Dani');
  expect(text).not.toMatch(/\d/);
});
