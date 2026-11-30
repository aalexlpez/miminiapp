import { useEffect, useRef, useState } from 'react';
import type { RecipeLabels } from './copy';
import { renderRecipeImages, type ImageSource } from './browser/recipe-image';
import { DialogStyles } from './VisualMeasureDialog';

export { prepareImageAssets } from './browser/recipe-image';
export { VisualMeasureDialog } from './VisualMeasureDialog';

type ImageFile = { url: string; name: string };

function release(files: ImageFile[]) {
  // The download can outlive the click or the dialog that created it.
  window.setTimeout(() => {
    for (const { url } of files) URL.revokeObjectURL(url);
  }, 60_000);
}

export default function RecipeImageExport({
  words,
  enabled,
  snapshot,
}: {
  words: RecipeLabels['image'];
  enabled: boolean;
  snapshot: () => ImageSource;
}) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [pages, setPages] = useState<ImageFile[]>([]);
  const mounted = useRef(false);
  const pending = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!pages.length) return;
    const element = dialog.current!;
    element.showModal();
    return () => {
      element.close();
      release(pages);
    };
  }, [pages]);

  async function download() {
    if (!enabled || pending.current) return;
    pending.current = true;
    setStatus('');
    setBusy(true);
    const files: ImageFile[] = [];
    let keepsFiles = false;
    try {
      const blobs = await renderRecipeImages(snapshot(), words);
      if (!mounted.current) return;
      for (const [index, blob] of blobs.entries()) {
        files.push({
          url: URL.createObjectURL(blob),
          name: `${words.filename}${blobs.length > 1 ? `-${index + 1}` : ''}.png`,
        });
      }
      const link = document.createElement('a');
      if (
        files.length === 1 &&
        'download' in link &&
        navigator.userActivation?.isActive !== false
      ) {
        link.href = files[0].url;
        link.download = files[0].name;
        document.body.append(link);
        try {
          link.click();
        } finally {
          link.remove();
        }
      } else {
        setPages(files);
        keepsFiles = true;
      }
      setStatus(words.ready);
    } catch {
      if (mounted.current) setStatus(words.error);
    } finally {
      if (!keepsFiles && files.length) release(files);
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <>
      <button
        ref={button}
        className="rm-image-button rm-press"
        type="button"
        disabled={!enabled}
        aria-disabled={busy || undefined}
        onClick={() => void download()}
      >
        <span>
          {busy
            ? words.busy
            : status === words.error
              ? words.retry
              : words.download}
        </span>
      </button>
      <span className="sr-only" role="status">
        {status}
      </span>
      {pages.length > 0 && (
        <dialog
          className="rm-portion-dialog rm-panel"
          ref={dialog}
          aria-labelledby="rm-image-pages"
          onClose={() => {
            setPages([]);
            button.current?.focus({ preventScroll: true });
          }}
        >
          <DialogStyles />
          <div className="rm-portion-heading">
            <h3 id="rm-image-pages">{words.pages}</h3>
            <button
              type="button"
              className="rm-press"
              onClick={() => dialog.current?.close()}
            >
              {words.close}
            </button>
          </div>
          <ul className="rm-image-files">
            {pages.map(({ url, name }, index) => {
              const label = words.page
                .replace('{page}', String(index + 1))
                .replace('{total}', String(pages.length));
              return (
                <li key={url}>
                  {pages.length > 1 && <strong>{label}</strong>}
                  <a
                    href={url}
                    download={name}
                    aria-label={`${words.save} · ${label}`}
                  >
                    {words.save}
                  </a>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${words.view} · ${label}`}
                  >
                    {words.view}
                  </a>
                </li>
              );
            })}
          </ul>
        </dialog>
      )}
    </>
  );
}
