/**
 * Time limits of the viewer (A5, TP-09): a step past its limit is stopped and
 * the worker replaced; steps waiting on that worker are released to try again.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  limited,
  OpenError,
  VIEWER_TIME_LIMIT_MS,
  viewerGeneration,
  WorkerReset,
} from '../browser/pdfjs';

const never = () => new Promise<never>(() => undefined);

describe('limited', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('passes the result through within the limit', async () => {
    await expect(limited(Promise.resolve(7))).resolves.toBe(7);
  });

  it('passes the error of the step through', async () => {
    const error = new Error('bad');
    await expect(limited(Promise.reject(error))).rejects.toBe(error);
  });

  it('stops a step past the limit, replaces the worker and releases the rest', async () => {
    const before = viewerGeneration();
    const cancel = vi.fn();
    const stuck = limited(never(), cancel);
    const waiting = limited(never());
    const caught = [stuck.catch((e) => e), waiting.catch((e) => e)];
    await vi.advanceTimersByTimeAsync(VIEWER_TIME_LIMIT_MS - 1);
    expect(cancel).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    const [own, other] = await Promise.all(caught);
    expect(own).toBeInstanceOf(OpenError);
    expect((own as OpenError).problem).toBe('timeout');
    expect(other).toBeInstanceOf(WorkerReset);
    expect(cancel).toHaveBeenCalledOnce();
    expect(viewerGeneration()).toBe(before + 1);
  });

  it('does not count the time a drag holds the thumbnails', async () => {
    let holding = true;
    const step = limited(never(), undefined, () => holding).catch((e) => e);
    await vi.advanceTimersByTimeAsync(VIEWER_TIME_LIMIT_MS * 3);
    holding = false;
    await vi.advanceTimersByTimeAsync(VIEWER_TIME_LIMIT_MS);
    expect(await step).toBeInstanceOf(OpenError);
  });

  it('a finished step is not released by a later reset', async () => {
    const done = limited(Promise.resolve('ok'));
    await expect(done).resolves.toBe('ok');
    const stuck = limited(never()).catch(() => undefined);
    await vi.advanceTimersByTimeAsync(VIEWER_TIME_LIMIT_MS);
    await stuck;
    await expect(done).resolves.toBe('ok');
  });
});
