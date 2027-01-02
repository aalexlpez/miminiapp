import type { CSSProperties, RefObject } from 'react';
import type { Person } from '../domain/people';
import { strength } from '../domain/split';
import { fill, plural } from '../i18n/fill';
import type { labels as Labels } from '../i18n/es';
import { TeamName } from './TeamName';

interface TeamsProps {
  readonly labels: typeof Labels;
  readonly teams: readonly (readonly Person[])[];
  readonly names: readonly string[];
  readonly gap: number;
  readonly showLevels: boolean;
  readonly heading: RefObject<HTMLHeadingElement | null>;
  readonly onRename: (team: number, name: string) => boolean;
}

/** How far the bubble goes: the edge of the vial stands for 6 points. */
const drift = (gap: number) => Math.min(1, gap / 6);

export function Teams({
  labels,
  teams,
  names,
  gap,
  showLevels,
  heading,
  onRename,
}: TeamsProps) {
  const strengths = teams.map(strength);
  // With two teams the bubble moves to the side of the lighter one.
  const side =
    teams.length === 2 && (strengths[0] ?? 0) < (strengths[1] ?? 0) ? -1 : 1;
  return (
    <>
      <div className="ep-verdict">
        <h2 ref={heading} tabIndex={-1}>
          {gap === 0 ? labels.result.even : plural(labels.result.gap, gap)}
        </h2>
        {gap > 0 && <p className="ep-note">{labels.result.minimum}</p>}
      </div>
      <div className="ep-level" aria-hidden="true">
        <div className="ep-level__vial">
          <div
            className="ep-level__drift"
            style={{ '--ep-drift': drift(gap) * side } as CSSProperties}
          >
            <div className="ep-level__bubble">
              <span />
            </div>
          </div>
        </div>
      </div>
      <div className="ep-teams" data-count={teams.length}>
        {teams.map((team, index) => (
          <section
            key={index}
            className="ep-team"
            data-team={index + 1}
            aria-label={names[index]}
          >
            <TeamName
              labels={labels.result}
              index={index}
              name={names[index] ?? ''}
              onRename={(name) => onRename(index, name)}
            />
            {showLevels && (
              <p className="ep-team__points">
                {plural(labels.result.points, strengths[index] ?? 0)}
              </p>
            )}
            <ul>
              {team.map((person) => (
                <li key={person.id} data-person={person.id}>
                  <span>{person.name}</span>
                  {showLevels && (
                    <span className="ep-team__level">
                      <span className="ep-visually-hidden">
                        {fill(labels.result.level, { level: person.level })}
                      </span>
                      <span aria-hidden="true">{person.level}</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
