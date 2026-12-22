/**
 * One page on the table (ficha, «La mesa»). The thumbnail is the card's single
 * stop in the table's arrow-key navigation; its own controls join the Tab order
 * only while the card is the active one.
 */
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { TablePage } from '../domain/table';
import type { TallerPdfLabels } from '../i18n/es';
import { Icon } from './Icons';
import { fill } from './text';

export type CardAction = 'rotate' | 'remove' | 'earlier' | 'later' | 'view';

export interface CardProps {
  readonly page: TablePage;
  readonly position: number;
  readonly total: number;
  readonly sourceName: string;
  readonly colour: number;
  /** Width / height of the page as it is in its source. */
  readonly ratio: number;
  /** For a photo: where it sits on its sheet, as a CSS `inset`. */
  readonly photoInset?: string;
  readonly thumb: string | 'failed' | undefined;
  readonly selected: boolean;
  readonly active: boolean;
  readonly placeholder: boolean;
  /** Order in this batch of new pages, for the dealing animation. */
  readonly deal: number | null;
  readonly labels: TallerPdfLabels['table'];
  readonly onVisible: (page: TablePage) => void;
  readonly onFocusCard: (id: string) => void;
  readonly onToggle: (id: string) => void;
  readonly onAction: (id: string, action: CardAction) => void;
  readonly onGrab: (id: string, event: ReactPointerEvent<HTMLElement>) => void;
  readonly register: (id: string, element: HTMLLIElement | null) => void;
}

export const Card = memo(function Card({
  page,
  position,
  total,
  sourceName,
  colour,
  ratio,
  photoInset,
  thumb,
  selected,
  active,
  placeholder,
  deal,
  labels,
  onVisible,
  onFocusCard,
  onToggle,
  onAction,
  onGrab,
  register,
}: CardProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const n = position + 1;

  useEffect(() => {
    const node = sheet.current;
    if (!node || thumb) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          onVisible(page);
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [page, thumb, onVisible]);

  // The menu opens towards the inside of the screen: a card in the first
  // column is narrower than the menu.
  const menuBox = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = menuBox.current;
    if (!node) return;
    node.removeAttribute('data-side');
    if (node.getBoundingClientRect().left < 8) node.dataset.side = 'start';
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !sheet.current?.parentElement?.contains(event.target as Node)
      ) {
        // `Esc` inside the menu returns the focus to its button.
        if (
          event instanceof KeyboardEvent &&
          menuBox.current?.contains(document.activeElement)
        )
          moreButton.current?.focus();
        setMenu(false);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [menu]);

  const name = [
    fill(labels.pageOf, { n, name: sourceName }),
    page.turn ? fill(labels.turned, { deg: page.turn }) : '',
    selected ? labels.selected : '',
  ]
    .filter(Boolean)
    .join(', ');
  const tab = active ? 0 : -1;
  const style = {
    '--tp-ratio': ratio,
    '--tp-turn': `${page.turn}deg`,
    '--tp-deal': deal === null ? undefined : `${deal * 40}ms`,
  } as CSSProperties;
  const act = (action: CardAction) => {
    setMenu(false);
    // The page stays where it is after a turn: the focus goes back to the
    // menu's button. The table places it after the other actions.
    if (action === 'rotate') moreButton.current?.focus();
    onAction(page.id, action);
  };

  return (
    <li
      ref={(element) => register(page.id, element)}
      className="tp-card"
      data-id={page.id}
      data-colour={colour}
      data-selected={selected || undefined}
      data-placeholder={placeholder || undefined}
      data-deal={deal === null ? undefined : ''}
      data-turned={page.turn % 180 ? '' : undefined}
      style={style}
    >
      <div
        ref={sheet}
        className="tp-sheet"
        onPointerDown={(event) => onGrab(page.id, event)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <button
          type="button"
          className="tp-thumb"
          tabIndex={tab}
          aria-label={name}
          aria-describedby="tp-table-help"
          onFocus={() => onFocusCard(page.id)}
          onClick={() => onAction(page.id, 'view')}
          data-card-focus
        >
          <span className="tp-paper">
            {thumb && thumb !== 'failed' ? (
              <img
                src={thumb}
                alt=""
                draggable={false}
                className={photoInset ? 'tp-photo' : undefined}
                style={photoInset ? { inset: photoInset } : undefined}
              />
            ) : (
              <span className="tp-blank">
                {thumb === 'failed' ? labels.noPreview : n}
              </span>
            )}
          </span>
        </button>
        <label className="tp-check">
          <input
            type="checkbox"
            tabIndex={tab}
            checked={selected}
            aria-label={fill(labels.select, { n })}
            onChange={() => onToggle(page.id)}
          />
          <span aria-hidden="true">
            <Icon name="check" />
          </span>
        </label>
        <button
          type="button"
          className="tp-round tp-rotate"
          tabIndex={tab}
          aria-label={fill(labels.rotatePage, { n })}
          onClick={() => onAction(page.id, 'rotate')}
        >
          <Icon name="rotate" />
        </button>
        <button
          ref={moreButton}
          type="button"
          className="tp-round tp-more"
          tabIndex={tab}
          aria-label={fill(labels.more, { n })}
          aria-expanded={menu}
          aria-haspopup="true"
          onClick={() => setMenu((open) => !open)}
        >
          <Icon name="more" />
        </button>
        {menu && (
          <div
            ref={menuBox}
            className="tp-menu"
            role="group"
            aria-label={fill(labels.page, { n })}
          >
            <button type="button" onClick={() => act('rotate')}>
              {labels.rotate}
            </button>
            <button type="button" onClick={() => act('remove')}>
              {labels.remove}
            </button>
            <button
              type="button"
              disabled={n === 1}
              onClick={() => act('earlier')}
            >
              {labels.earlier}
            </button>
            <button
              type="button"
              disabled={n === total}
              onClick={() => act('later')}
            >
              {labels.later}
            </button>
            <button type="button" onClick={() => act('view')}>
              {labels.view}
            </button>
          </div>
        )}
      </div>
      <p className="tp-caption" aria-hidden="true">
        <span className="tp-number">{n}</span>
        <span className="tp-tag">{sourceName}</span>
      </p>
    </li>
  );
});
