import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaymentsMap } from '../components/PaymentsMap';

function people(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index}`,
    name: `Persona número ${index}`,
  }));
}

describe('payments map', () => {
  it('names up to eight people and keeps longer names short', () => {
    const { container } = render(
      <PaymentsMap people={people(8)} raw={[]} minimal={[]} replay="a" />,
    );
    const names = [...container.querySelectorAll('.cc-map__name')];
    expect(names).toHaveLength(8);
    expect(names[0]?.textContent).toBe('Persona núm…');
    expect(container.querySelector('.cc-map')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('keeps only initials past eight people, where the names would collide', () => {
    const { container } = render(
      <PaymentsMap people={people(9)} raw={[]} minimal={[]} replay="a" />,
    );
    expect(container.querySelectorAll('.cc-map__name')).toHaveLength(0);
    expect(container.querySelectorAll('.cc-map__initials')).toHaveLength(9);
  });

  it('never cuts a character in half', () => {
    const { container } = render(
      <PaymentsMap
        people={[
          { id: 'p1', name: 'Ana 😀😀😀😀😀😀😀' },
          { id: 'p2', name: 'Beto 👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻' },
        ]}
        raw={[]}
        minimal={[]}
        replay="a"
      />,
    );
    const names = [...container.querySelectorAll('.cc-map__name')].map(
      (name) => name.textContent ?? '',
    );
    // Before CC-02: «Ana 😀😀😀\ud83d…», half an emoji.
    expect(names).toEqual(['Ana 😀😀😀😀😀😀😀', 'Beto 👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻👩‍💻…']);
  });
});
