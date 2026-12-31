import { describe, expect, it, vi } from 'vitest';
import {
  LIVE_CLEAN_CHECKS,
  LIVE_LIMIT_MS,
  LIVE_PAUSE_MS,
  livePath,
  waitForRelease,
} from '../../scripts/release/live.ts';
import { sha256 } from '../../scripts/release/manifest.ts';

const origin = 'https://miminiapp-staging.miminiapp-lab.workers.dev';
const site: Record<string, string> = {
  '/404': 'not found',
  '/es/': '<link href="/_astro/new.css">',
  '/es/privacidad/': '<p>Privacidad</p>',
  '/_astro/new.css': 'body{}',
};
const files = {
  _redirects: sha256('/ /es/ 301'),
  'index.html': sha256('redirect'),
  '404.html': sha256(site['/404']),
  'es/index.html': sha256(site['/es/']),
  'es/privacidad/index.html': sha256(site['/es/privacidad/']),
  '_astro/new.css': sha256(site['/_astro/new.css']),
};

type Answer = (path: string, check: number) => Response | undefined;

/** Serves the whole site except where `answer` says otherwise in that check. */
function edge(answer: Answer = () => undefined) {
  let time = 0;
  let check = 1;
  const log = vi.fn();
  const fetch = vi.fn(async (url: URL | RequestInfo) => {
    const path = new URL(String(url)).pathname;
    return answer(path, check) ?? new Response(site[path]);
  });
  const sleep = vi.fn(async (ms: number) => {
    time += ms;
    check += 1;
  });
  return {
    fetch,
    sleep,
    log,
    run: () =>
      waitForRelease(origin, files, { fetch, sleep, log, now: () => time }),
  };
}

describe('the wait for a published release', () => {
  it('maps release files to the addresses the host serves', () => {
    expect(livePath('es/index.html')).toBe('/es/');
    expect(livePath('es/apps/plan-b/index.html')).toBe('/es/apps/plan-b/');
    expect(livePath('404.html')).toBe('/404');
    expect(livePath('_astro/new.css')).toBe('/_astro/new.css');
    for (const file of ['index.html', '_redirects', '_headers'])
      expect(livePath(file)).toBeNull();
  });

  it('finishes after several clean checks of every public file', async () => {
    const { fetch, sleep, run } = edge();
    await run();
    expect(sleep).toHaveBeenCalledTimes(LIVE_CLEAN_CHECKS - 1);
    expect(sleep).toHaveBeenCalledWith(LIVE_PAUSE_MS);
    expect(fetch).toHaveBeenCalledTimes(
      LIVE_CLEAN_CHECKS * Object.keys(site).length,
    );
  });

  it.each<[string, Answer]>([
    [
      'a new page whose stylesheet still answers 404',
      (path, check) =>
        path === '/_astro/new.css' && check <= 4
          ? new Response('', { status: 404 })
          : undefined,
    ],
    [
      'a page of the previous version',
      (path, check) =>
        path === '/es/privacidad/' && check <= 4
          ? new Response('<p>Before</p>')
          : undefined,
    ],
  ])('waits for %s', async (_, answer) => {
    const { sleep, log, run } = edge(answer);
    await run();
    expect(sleep).toHaveBeenCalledTimes(4 + LIVE_CLEAN_CHECKS - 1);
    expect(log).toHaveBeenCalledWith(
      'Waiting for Cloudflare. Files not ready: 1.',
    );
  });

  it('starts counting again when an old answer comes back', async () => {
    const { sleep, run } = edge((path, check) =>
      path === '/es/' && check === LIVE_CLEAN_CHECKS
        ? new Response('old')
        : undefined,
    );
    await run();
    expect(sleep).toHaveBeenCalledTimes(2 * LIVE_CLEAN_CHECKS - 1);
  });

  it('treats a network failure as not ready', async () => {
    const { sleep, run } = edge((path, check) => {
      if (path === '/es/' && check === 1) throw new Error('reset');
      return undefined;
    });
    await run();
    expect(sleep).toHaveBeenCalledTimes(LIVE_CLEAN_CHECKS);
  });

  it('fails and names the files when the site stays incomplete', async () => {
    const { sleep, run } = edge((path) =>
      path === '/_astro/new.css'
        ? new Response('', { status: 404 })
        : path === '/es/'
          ? new Response('old')
          : undefined,
    );
    await expect(run()).rejects.toThrow(
      /does not serve the whole release[^]*\/_astro\/new\.css \(404\)\n\/es\/ \(another version\)$/,
    );
    expect(sleep).toHaveBeenCalledTimes(LIVE_LIMIT_MS / LIVE_PAUSE_MS);
  });

  it('never accepts a redirect in place of a page', async () => {
    const { run } = edge((path) =>
      path === '/es/'
        ? new Response(null, { status: 307, headers: { location: '/en/' } })
        : undefined,
    );
    await expect(run()).rejects.toThrow('/es/ (307)');
  });

  it('rejects a release without public files', async () => {
    await expect(
      waitForRelease(origin, { _redirects: sha256('') }),
    ).rejects.toThrow('no public files');
  });
});
