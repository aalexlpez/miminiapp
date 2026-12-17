/**
 * «Listo» (ficha, «Salidas»): what was saved, «Compartir» when the browser can
 * share that file, and, after the first download, «Compartir Taller PDF o
 * MiMiniApp», which passes on only the page's link.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { TallerPdfLabels } from '../i18n/es';
import { fill } from './text';

/** A page that can be passed on: the miniapp or the whole site. */
export interface ShareLink {
  readonly title: string;
  readonly text: string;
  readonly path: string;
}

export interface Saved {
  readonly file: File;
  readonly pages: number;
  readonly size: string;
  readonly reduced: boolean;
}

interface DoneDialogProps {
  readonly saved: Saved;
  readonly links: { readonly app: ShareLink; readonly site: ShareLink };
  readonly labels: TallerPdfLabels['done'];
  readonly onClose: () => void;
}

type LinkNote = { readonly copied: boolean; readonly url: string };

export function DoneDialog({ saved, links, labels, onClose }: DoneDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [note, setNote] = useState<LinkNote | null>(null);
  const canShareFile =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files: [saved.file] });

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  // Only the page is shared, never the files; without a share sheet the
  // link is copied, or shown to copy by hand.
  const shareLink = async (link: ShareLink) => {
    const url = new URL(link.path, location.origin).href;
    const data = { title: link.title, text: link.text, url };
    setNote(null);
    if (
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare(data))
    ) {
      await navigator.share(data).catch(() => {
        // Cancelling the share sheet is not an error.
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote({ copied: true, url });
    } catch {
      setNote({ copied: false, url });
    }
  };

  return (
    <dialog
      ref={dialog}
      className="tp-viewer tp-done"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <div className="tp-done-body">
        <h2 id={`${id}-title`}>
          {fill(saved.pages === 1 ? labels.titleOne : labels.title, {
            n: saved.pages,
            size: saved.size,
          })}
        </h2>
        <p className="tp-note tp-file-name">{saved.file.name}</p>
        {saved.reduced && <p className="tp-note">{labels.reduced}</p>}
        <div className="tp-row">
          {canShareFile && (
            <button
              type="button"
              className="tp-button"
              onClick={() => {
                void navigator.share({ files: [saved.file] }).catch(() => {
                  // Cancelling the share sheet is not an error.
                });
              }}
            >
              {labels.share}
            </button>
          )}
          <button
            type="button"
            className="tp-button tp-primary"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            {labels.keepEditing}
          </button>
        </div>
        <div className="tp-after-save">
          <p>{labels.afterSave}</p>
          <div className="tp-row">
            <button
              type="button"
              className="tp-button"
              onClick={() => void shareLink(links.app)}
            >
              {labels.shareApp}
            </button>
            <button
              type="button"
              className="tp-button"
              onClick={() => void shareLink(links.site)}
            >
              {labels.shareSite}
            </button>
          </div>
          <p className="tp-note" role="status">
            {note?.copied ? labels.linkCopied : ''}
          </p>
          {note && !note.copied && (
            <p className="tp-note tp-manual-link">
              {labels.linkManual} <span>{note.url}</span>
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
