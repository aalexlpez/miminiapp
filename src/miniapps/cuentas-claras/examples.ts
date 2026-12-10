/** Made-up examples of the ficha: the dinner and the trip, in MXN. */
import type { Workspace } from './domain/accounts';

export const exampleIds = ['cena', 'viaje'] as const;
export type ExampleId = (typeof exampleIds)[number];

const dinner = ['Ana', 'Beto', 'Carla', 'Dani', 'Eli', 'Fer'];
const trip = ['Ana', 'Luis', 'Marta', 'Pablo'];
const people = (names: readonly string[], prefix: string) =>
  names.map((name, index) => ({ id: `${prefix}${index + 1}`, name }));
const everyone = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${index + 1}`);

export function exampleWorkspace(id: ExampleId): Workspace {
  if (id === 'cena') {
    const amounts = ['400', '300', '200', '200', '100', '0'];
    return {
      people: people(dinner, 'cena-'),
      currency: 'MXN',
      mode: 'bill',
      bill: Object.fromEntries(
        amounts.map((amount, index) => [`cena-${index + 1}`, amount]),
      ),
      tip: null,
      expenses: [],
      paid: { bill: [], expenses: [] },
    };
  }
  const all = everyone('viaje-', trip.length);
  return {
    people: people(trip, 'viaje-'),
    currency: 'MXN',
    mode: 'expenses',
    bill: {},
    tip: null,
    paid: { bill: [], expenses: [] },
    expenses: [
      {
        id: 'viaje-g1',
        payer: 'viaje-1',
        amount: 240_000,
        participants: all,
        concept: '',
        conceptKey: 'hospedaje',
      },
      {
        id: 'viaje-g2',
        payer: 'viaje-2',
        amount: 120_000,
        participants: all,
        concept: '',
        conceptKey: 'gasolina',
      },
      {
        id: 'viaje-g3',
        payer: 'viaje-3',
        amount: 80_000,
        participants: all,
        concept: '',
        conceptKey: 'super',
      },
    ],
  };
}
