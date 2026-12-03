import { describe, expect, it } from 'vitest';
import {
  addCriterion,
  addOption,
  emptyDecision,
  evaluate,
  fromData,
  nameError,
  nextEmptyCell,
  parseDecision,
  progress,
  removeCriterion,
  removeOption,
  renameItem,
  setQuestion,
  setRating,
  setWeight,
  type Decision,
  type DecisionData,
  type Level,
} from '../domain/decision';

// Expectations below are worked out by hand from the formulas in
// docs/product-specs/sopesa.md, not by running this code.

const moving: DecisionData = {
  question: '¿Me mudo o no?',
  options: ['Quedarme', 'Mudarme'],
  criteria: [
    { name: 'Costo mensual', weight: 5 },
    { name: 'Tiempo de traslado', weight: 4 },
    { name: 'Espacio', weight: 3 },
    { name: 'Barrio', weight: 4 },
    { name: 'Luz', weight: 2 },
  ],
  ratings: [
    [4, 2],
    [2, 5],
    [2, 4],
    [5, 2],
    [2, 5],
  ],
};

function names(decision: Decision) {
  const all = [...decision.options, ...decision.criteria];
  return (id: string | null | undefined) =>
    all.find((item) => item.id === id)?.name ?? null;
}

function grid(
  options: string[],
  weights: (Level | null)[],
  ratings: Level[][],
): Decision {
  return fromData({
    question: '',
    options,
    criteria: weights.map((weight, index) => ({
      name: `C${index + 1}`,
      weight,
    })),
    ratings,
  });
}

describe('Sopesa scores', () => {
  it('scores the moving example 58 to 56 with traslado for and barrio against', () => {
    const decision = fromData(moving);
    const result = evaluate(decision);
    const name = names(decision);
    // max = 4·(5+4+3+4+2) = 72. Mudarme: 5·1+4·4+3·3+4·1+2·4 = 42 → 58,3.
    // Quedarme: 5·3+4·1+3·1+4·4+2·1 = 40 → 55,6.
    expect(result?.max).toBe(72);
    expect(
      result?.scores.map((s) => [
        name(s.optionId),
        s.points,
        s.display,
        s.rank,
      ]),
    ).toEqual([
      ['Mudarme', 42, 58, 1],
      ['Quedarme', 40, 56, 2],
    ]);
    expect(result?.tie).toBe(false);
    expect(
      result?.contributions.map((c) => [name(c.criterionId), c.value]),
    ).toEqual([
      ['Costo mensual', -10],
      ['Tiempo de traslado', 12],
      ['Espacio', 6],
      ['Barrio', -12],
      ['Luz', 6],
    ]);
    expect(name(result?.favor)).toBe('Tiempo de traslado');
    expect(name(result?.against)).toBe('Barrio');
  });

  it('calls the example tight and suggests caring a bit more about barrio', () => {
    const decision = fromData(moving);
    const firmness = evaluate(decision)?.firmness;
    const name = names(decision);
    // One-step flips: Barrio up, Traslado down, Luz down; Espacio down ties.
    // Flips beat ties, raising beats lowering.
    expect(firmness?.level).toBe('tight');
    expect(name(firmness?.change?.criterionId)).toBe('Barrio');
    expect(firmness?.change).toMatchObject({
      weight: 5,
      direction: 'up',
      flips: true,
    });
    expect(name(firmness?.change?.leader)).toBe('Quedarme');
    const change = firmness?.change;
    if (!change) throw new Error('expected a change');
    // max 76; Quedarme 44 → 57,9 = 58; Mudarme 43 → 56,6 = 57.
    const preview = evaluate(decision, change);
    expect(preview?.max).toBe(76);
    expect(
      preview?.scores.map((s) => [name(s.optionId), s.points, s.display]),
    ).toEqual([
      ['Quedarme', 44, 58],
      ['Mudarme', 43, 57],
    ]);
  });

  it('shares ranks on equal points and keeps creation order', () => {
    // A: 3·2 = 6, B: 3·2 = 6, C: 3·4 = 12. max 12.
    const result = evaluate(grid(['A', 'B', 'C'], [3], [[3, 3, 5]]));
    expect(result?.scores.map((s) => [s.optionId, s.rank, s.display])).toEqual([
      ['o3', 1, 100],
      ['o1', 2, 50],
      ['o2', 2, 50],
    ]);
    expect(result?.tie).toBe(false);
  });

  it('uses one decimal only when different points round to the same integer', () => {
    // Weights 5 ×7 and 1 → max 4·36 = 144. Rows 1–4: both 5 → 80 points each.
    // Row 8 (weight 1): A 3 → 82 = 56,94 → 57; B 4 → 83 = 57,64 → 58.
    const decision = grid(
      ['A', 'B'],
      [5, 5, 5, 5, 5, 5, 5, 1],
      [
        [5, 5],
        [5, 5],
        [5, 5],
        [5, 5],
        [1, 1],
        [1, 1],
        [1, 1],
        [3, 4],
      ],
    );
    const plain = evaluate(decision);
    expect(
      plain?.scores.map((s) => [s.optionId, s.display, s.decimals]),
    ).toEqual([
      ['o2', 58, 0],
      ['o1', 57, 0],
    ]);
    // Row 8 → A 4, B 5: A 83 = 57,64 and B 84 = 58,33 both round to 58.
    const closer = setRating(
      setRating(decision, 'o1', 'c10', 4),
      'o2',
      'c10',
      5,
    );
    expect(
      evaluate(closer)?.scores.map((s) => [
        s.optionId,
        s.points,
        s.display,
        s.decimals,
      ]),
    ).toEqual([
      ['o2', 84, 58.3, 1],
      ['o1', 83, 57.6, 1],
    ]);
  });

  it('rounds halves up', () => {
    // Weights 1 and 1 → max 8. A: ratings 2 and 3 → 3 points = 37,5 → 38.
    const result = evaluate(
      grid(
        ['A', 'B'],
        [1, 1],
        [
          [2, 1],
          [3, 1],
        ],
      ),
    );
    expect(result?.scores.map((s) => [s.optionId, s.display])).toEqual([
      ['o1', 38],
      ['o2', 0],
    ]);
  });

  it('handles the 5 × 8 maximum with all weights and ratings at the top', () => {
    const weights: Level[] = [5, 5, 5, 5, 5, 5, 5, 5];
    const ratings = weights.map((): Level[] => [5, 5, 5, 5, 4]);
    const result = evaluate(grid(['A', 'B', 'C', 'D', 'E'], weights, ratings));
    expect(result?.max).toBe(160);
    expect(result?.scores.map((s) => s.display)).toEqual([
      100, 100, 100, 100, 75,
    ]);
    expect(result?.winners).toEqual(['o1', 'o2', 'o3', 'o4']);
    expect(result?.tie).toBe(true);
  });
});

describe('Sopesa firmness and ties', () => {
  it('is firm when no single importance can flip the result', () => {
    // A is better or equal everywhere and strictly better on C1.
    const result = evaluate(
      grid(
        ['A', 'B'],
        [3, 3],
        [
          [5, 1],
          [3, 3],
        ],
      ),
    );
    expect(result?.firmness).toEqual({ level: 'firm' });
  });

  it('is clear when two steps or more are needed', () => {
    // C1 w1: A 5, B 1. C2 w2: A 1, B 2. A = 4, B = 2.
    // C2 → 3: B 3 (A still wins); → 4: tie (2 steps); → 5: flip (3 steps).
    // C1 is already at 1 and raising it only helps A, so the answer is clear.
    const decision = grid(
      ['A', 'B'],
      [1, 2],
      [
        [5, 1],
        [1, 2],
      ],
    );
    const result = evaluate(decision);
    expect(result?.firmness).toMatchObject({
      level: 'clear',
      change: { criterionId: 'c4', weight: 4, direction: 'up', flips: false },
    });
  });

  it('reports a tie as tight when it is the nearest change', () => {
    // Weights 2, 2. A = 2·4 + 2·0 = 8. B = 2·2 + 2·1 = 6.
    // C1 down to 1: A 4, B 2+2=4 → tie. C2 up to 3: A 8, B 4+3 = 7 → A still.
    // C2 to 4 ties and to 5 flips, but both are further away.
    const result = evaluate(
      grid(
        ['A', 'B'],
        [2, 2],
        [
          [5, 3],
          [1, 2],
        ],
      ),
    );
    expect(result?.firmness).toMatchObject({
      level: 'tight',
      change: { criterionId: 'c3', weight: 1, direction: 'down', flips: false },
    });
  });

  it('offers a tie-break by raising the first criterion that separates the tie', () => {
    // A = 2·4 + 2·0 = 8, B = 2·0 + 2·4 = 8. Raising C1 → A ahead.
    const result = evaluate(
      grid(
        ['A', 'B'],
        [2, 2],
        [
          [5, 1],
          [1, 5],
        ],
      ),
    );
    expect(result?.tie).toBe(true);
    expect(result?.firmness).toBeNull();
    expect(result?.contributions).toEqual([]);
    expect(result?.tieBreak).toEqual({
      criterionId: 'c3',
      weight: 3,
      leader: 'o1',
    });
  });

  it('skips criteria at the top and finds none when tied options are identical', () => {
    // Both criteria at 5: A 20, B 20, nothing can be raised.
    const tied = evaluate(
      grid(
        ['A', 'B'],
        [5, 5],
        [
          [5, 1],
          [1, 5],
        ],
      ),
    );
    expect(tied?.tie).toBe(true);
    expect(tied?.tieBreak).toBeNull();
    const same = evaluate(grid(['A', 'B'], [2], [[4, 4]]));
    expect(same?.tieBreak).toBeNull();
  });

  it('does not offer a tie-break that hands the win to an option outside the tie', () => {
    // C1 w1 [1,1,5], C2 w3 [5,3,1], C3 w3 [1,3,3]: A 12, B 12, C 10.
    // Raising C1 → C 14 wins alone, outside the tie: skipped.
    // Raising C2 → A 16, B 14, C 10: A ahead.
    const result = evaluate(
      grid(
        ['A', 'B', 'C'],
        [1, 3, 3],
        [
          [1, 1, 5],
          [5, 3, 1],
          [1, 3, 3],
        ],
      ),
    );
    expect(result?.winners).toEqual(['o1', 'o2']);
    expect(result?.tieBreak).toEqual({
      criterionId: 'c5',
      weight: 4,
      leader: 'o1',
    });
  });
});

describe('Sopesa editing', () => {
  it('rejects empty, long and duplicate names ignoring case and accents', () => {
    const decision = fromData({ ...moving, criteria: [], ratings: [] });
    expect(nameError('   ', decision.options)).toBe('empty');
    expect(nameError('x'.repeat(41), decision.options)).toBe('tooLong');
    expect(nameError('x'.repeat(40), decision.options)).toBeNull();
    expect(nameError('  mudarme ', decision.options)).toBe('duplicate');
    expect(nameError('MÚDARME', decision.options)).toBe('duplicate');
    expect(nameError('Mudarme', decision.options, 'o2')).toBeNull();
    expect(
      addOption(decision, '  Vender   todo ').decision?.options[2]?.name,
    ).toBe('Vender todo');
  });

  it('enforces 5 options and 8 criteria', () => {
    let decision = emptyDecision;
    for (const name of ['A', 'B', 'C', 'D', 'E'])
      decision = addOption(decision, name).decision ?? decision;
    expect(addOption(decision, 'F').error).toBe('limit');
    for (const name of ['1', '2', '3', '4', '5', '6', '7', '8'])
      decision = addCriterion(decision, name).decision ?? decision;
    expect(decision.criteria).toHaveLength(8);
    expect(addCriterion(decision, '9').error).toBe('limit');
  });

  it('keeps the question within 80 characters', () => {
    expect([
      ...setQuestion(emptyDecision, 'é'.repeat(90)).question,
    ]).toHaveLength(80);
  });

  it('removes ratings with their option or criterion', () => {
    const decision = fromData(moving);
    const withoutOption = removeOption(decision, 'o1');
    expect(
      Object.keys(withoutOption.ratings).every((k) => !k.startsWith('o1:')),
    ).toBe(true);
    expect(Object.keys(withoutOption.ratings)).toHaveLength(5);
    const withoutCriterion = removeCriterion(decision, 'c3');
    expect(Object.keys(withoutCriterion.ratings)).toHaveLength(8);
    expect(renameItem(decision, 'criteria', 'c3', 'luz').error).toBe(
      'duplicate',
    );
  });

  it('counts missing importances and ratings and needs 2 options and 1 criterion', () => {
    const starter = fromData({
      ...moving,
      criteria: moving.criteria
        .slice(0, 4)
        .map(({ name }) => ({ name, weight: null })),
      ratings: [],
    });
    expect(progress(starter)).toEqual({
      missing: 12,
      enoughOptions: true,
      enoughCriteria: true,
      complete: false,
    });
    expect(evaluate(starter)).toBeNull();
    expect(progress(emptyDecision)).toMatchObject({
      missing: 0,
      enoughOptions: false,
      enoughCriteria: false,
      complete: false,
    });
    const rated = setWeight(starter, 'c3', 3);
    expect(progress(rated).missing).toBe(11);
  });

  it('moves to the next empty rating in reading order and wraps around', () => {
    let decision = fromData({
      question: '',
      options: ['A', 'B'],
      criteria: [
        { name: 'X', weight: 3 },
        { name: 'Y', weight: 3 },
      ],
      ratings: [],
    });
    expect(nextEmptyCell(decision, 'o1', 'c3')).toMatchObject({
      optionId: 'o2',
      criterionId: 'c3',
    });
    decision = setRating(decision, 'o1', 'c4', 2);
    expect(nextEmptyCell(decision, 'o2', 'c3')).toMatchObject({
      optionId: 'o2',
      criterionId: 'c4',
    });
    expect(nextEmptyCell(decision, 'o2', 'c4')).toMatchObject({
      optionId: 'o1',
      criterionId: 'c3',
    });
  });
});

describe('Sopesa session data', () => {
  it('round-trips a valid decision', () => {
    const decision = fromData(moving);
    expect(parseDecision(JSON.parse(JSON.stringify(decision)))).toEqual(
      decision,
    );
  });

  it.each([
    ['null', null],
    ['wrong question', { ...fromData(moving), question: 3 }],
    ['long question', { ...fromData(moving), question: 'x'.repeat(81) }],
    [
      'bad weight',
      { ...fromData(moving), criteria: [{ id: 'c3', name: 'X', weight: 6 }] },
    ],
    [
      'duplicate names',
      {
        ...fromData(moving),
        ratings: {},
        options: [
          { id: 'o1', name: 'A' },
          { id: 'o2', name: 'a' },
        ],
      },
    ],
    ['unknown rating', { ...fromData(moving), ratings: { 'o9:c3': 2 } }],
    ['bad rating', { ...fromData(moving), ratings: { 'o1:c3': 0 } }],
    ['id beyond next', { ...fromData(moving), next: 2 }],
    [
      'six options',
      {
        ...emptyDecision,
        options: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `o${n}`, name: `${n}` })),
        next: 7,
      },
    ],
  ])('rejects %s', (_label, value) => {
    expect(parseDecision(value)).toBeNull();
  });
});

describe('Sopesa what-if shortcut (SP-07, < 2 ms)', () => {
  // Brute force: recount the whole table for every one-criterion change.
  const leadersAfter = (
    decision: Decision,
    criterionId: string,
    weight: Level,
  ) => evaluate(decision, { criterionId, weight })?.winners ?? [];
  const random = (seed: number) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };

  it('matches recounting the table for firmness and tie-breaks', () => {
    const next = random(7);
    const pick = () => (1 + Math.floor(next() * 5)) as Level;
    for (let run = 0; run < 400; run += 1) {
      const options = 2 + Math.floor(next() * 4);
      const criteria = 1 + Math.floor(next() * 8);
      const decision = fromData({
        question: '',
        options: Array.from({ length: options }, (_, i) => `O${i}`),
        criteria: Array.from({ length: criteria }, (_, i) => ({
          name: `C${i}`,
          weight: pick(),
        })),
        ratings: Array.from({ length: criteria }, () =>
          Array.from({ length: options }, () => (next() < 0.5 ? 3 : pick())),
        ),
      });
      const result = evaluate(decision);
      if (!result) throw new Error('A complete decision has a result.');
      if (result.tie) {
        const expected = decision.criteria
          .filter((c) => c.weight !== null && c.weight < 5)
          .map((c) => ({
            criterionId: c.id,
            weight: ((c.weight ?? 0) + 1) as Level,
            top: leadersAfter(decision, c.id, ((c.weight ?? 0) + 1) as Level),
          }))
          .find(
            ({ top }) =>
              top.length === 1 && result.winners.includes(top[0] ?? ''),
          );
        expect(result.tieBreak?.criterionId ?? null).toBe(
          expected?.criterionId ?? null,
        );
        if (expected) expect(result.tieBreak?.leader).toBe(expected.top[0]);
        continue;
      }
      const winner = result.winners[0] ?? '';
      // Every change the firmness reports turns the winner over, and none
      // with fewer steps does.
      const turns = decision.criteria.flatMap((c) =>
        ([1, 2, 3, 4, 5] as const)
          .filter((w) => w !== c.weight)
          .map((w) => ({
            id: c.id,
            weight: w,
            steps: Math.abs(w - (c.weight ?? 0)),
            top: leadersAfter(decision, c.id, w),
          }))
          .filter(({ top }) => !(top.length === 1 && top[0] === winner)),
      );
      const fewest = Math.min(...turns.map((t) => t.steps));
      const change = result.firmness?.change;
      if (!change) {
        expect(turns).toEqual([]);
        expect(result.firmness?.level).toBe('firm');
        continue;
      }
      const turn = turns.find(
        (t) => t.id === change.criterionId && t.weight === change.weight,
      );
      expect(turn?.steps).toBe(fewest);
      expect(change.flips).toBe(turn?.top.length === 1);
      expect(change.leader).toBe(
        turn?.top.find((id) => id !== winner) ?? winner,
      );
      expect(result.firmness?.level).toBe(fewest === 1 ? 'tight' : 'clear');
    }
  });
});
