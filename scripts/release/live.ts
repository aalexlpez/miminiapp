import { sha256 } from './manifest.ts';

/** Clean checks in a row that show the edge no longer mixes two versions. */
export const LIVE_CLEAN_CHECKS = 3;
export const LIVE_PAUSE_MS = 5_000;
/** After this, a site that is still incomplete counts as a failure. */
export const LIVE_LIMIT_MS = 180_000;
const requestTimeoutMs = 10_000;
const parallelRequests = 16;

export interface LiveOptions {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (message: string) => void;
}

/** Public address of a release file; `null` when the host never serves it. */
export function livePath(file: string): string | null {
  // `_redirects` configures the host and sends `/` to the Spanish home.
  if (file === '_redirects' || file === '_headers' || file === 'index.html')
    return null;
  return encodeURI(
    `/${file.replace(/\/index\.html$/, '/').replace(/\.html$/, '')}`,
  );
}

/**
 * Cloudflare can take a while to serve a deployment everywhere: meanwhile a new
 * page may ask for a stylesheet that still answers 404, or an old page for one
 * that is gone. Resolves once every file is served with its exact bytes.
 */
export async function waitForRelease(
  origin: string,
  files: Record<string, string>,
  options: LiveOptions = {},
): Promise<void> {
  const request = options.fetch ?? globalThis.fetch;
  const sleep =
    options.sleep ??
    ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? Date.now;
  const log = options.log ?? console.log;
  const expected = Object.entries(files).flatMap(([file, digest]) => {
    const path = livePath(file);
    return path ? [{ path, digest }] : [];
  });
  if (!expected.length) throw new Error('The release has no public files.');

  async function problem({ path, digest }: (typeof expected)[number]) {
    try {
      const response = await request(new URL(path, origin), {
        redirect: 'manual',
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (response.status !== 200) return `${path} (${response.status})`;
      return sha256(bytes) === digest ? null : `${path} (another version)`;
    } catch {
      return `${path} (no response)`;
    }
  }

  async function check() {
    const queue = [...expected];
    const problems: string[] = [];
    await Promise.all(
      Array.from({ length: parallelRequests }, async () => {
        for (let item = queue.shift(); item; item = queue.shift()) {
          const found = await problem(item);
          if (found) problems.push(found);
        }
      }),
    );
    return problems.sort();
  }

  const started = now();
  let clean = 0;
  for (;;) {
    const problems = await check();
    clean = problems.length ? 0 : clean + 1;
    if (clean === LIVE_CLEAN_CHECKS) {
      log('Cloudflare serves the whole release.');
      return;
    }
    if (now() - started >= LIVE_LIMIT_MS)
      throw new Error(
        [
          'Cloudflare does not serve the whole release steadily. Last check:',
          ...(problems.length ? problems.slice(0, 10) : ['no problems']),
        ].join('\n'),
      );
    if (problems.length)
      log(`Waiting for Cloudflare. Files not ready: ${problems.length}.`);
    await sleep(LIVE_PAUSE_MS);
  }
}
