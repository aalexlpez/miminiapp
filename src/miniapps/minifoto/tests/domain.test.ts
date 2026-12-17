import { describe, expect, it } from 'vitest';
import {
  fictitiousExifSegment,
  hasMetadataBlocks,
  insertSegment,
  readHiddenData,
} from '../domain/exif';
import {
  fitPhoto,
  qualityRange,
  reductionFactor,
  searchQuality,
} from '../domain/fit';
import {
  centredView,
  clampView,
  cropRect,
  halvingSteps,
  panView,
  resizeView,
  sameProportion,
  turnSize,
  workingSize,
  zoomView,
} from '../domain/geometry';
import {
  centimetresToPixels,
  formatBytes,
  parseCentimetres,
  parsePixels,
  parsePpi,
  parseWeight,
  percentLighter,
  type Size,
} from '../domain/requirement';

describe('requirement', () => {
  it.each([
    ['200', 200],
    [' 200 KB ', 200],
    ['200kb', 200],
    ['1 MB', 1000],
    ['1,5 MB', 1500],
    ['1.5mb', 1500],
    ['10', 10],
    ['10000', 10_000],
    // Thousands as people and forms write them, never a decimal of KB.
    ['10.000', 10_000],
    ['10.000 KB', 10_000],
    ['1.000', 1000],
    ['10 000', 10_000],
    ['10\u00a0000 KB', 10_000],
    ['2,000 KB', 2000],
    ['1.500 kb', 1500],
    // MB keep their decimals.
    ['1.5 MB', 1500],
    ['0,5 MB', 500],
    ['1.500 MB', 1500],
    ['10.00', 10],
  ])('reads the weight %j as %d KB', (text, kb) => {
    expect(parseWeight(text)).toEqual({ ok: true, value: kb });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['doscientos', 'number'],
    ['200,5', 'number'],
    ['-5', 'number'],
    ['9', 'range'],
    ['10001', 'range'],
    ['11 MB', 'range'],
    ['10.001', 'range'],
    ['1.000.000', 'range'],
    ['1.0000', 'range'],
    ['1.000,5', 'number'],
  ])('rejects the weight %j (%s)', (text, error) => {
    expect(parseWeight(text)).toEqual({ ok: false, error });
  });

  it('converts centimetres at 300 ppp: 2,5 × 3 cm is 295 × 354 px', () => {
    expect(centimetresToPixels(2.5, 300)).toBe(295);
    expect(centimetresToPixels(3, 300)).toBe(354);
    expect(centimetresToPixels(3.5, 300)).toBe(413);
    expect(centimetresToPixels(4.5, 300)).toBe(531);
  });

  // Expectations worked out by hand: px = round(cm ÷ 2,54 × ppp).
  it.each([
    [2.5, 300, 295],
    [3, 300, 354],
    [3.5, 300, 413],
    [4.5, 300, 531],
    [2.5, 600, 591],
    [3, 600, 709],
    [5, 72, 142],
    [30, 600, 7087],
  ])('%s cm at %s ppp is %s px', (cm, ppi, px) => {
    expect(centimetresToPixels(cm, ppi)).toBe(px);
  });

  it('checks pixels, centimetres and ppp ranges', () => {
    expect(parsePixels('600')).toEqual({ ok: true, value: 600 });
    expect(parsePixels('600 px')).toEqual({ ok: true, value: 600 });
    expect(parsePixels('15')).toEqual({ ok: false, error: 'range' });
    expect(parsePixels('8001')).toEqual({ ok: false, error: 'range' });
    expect(parsePixels('6,5')).toEqual({ ok: false, error: 'number' });
    expect(parseCentimetres('2,5')).toEqual({ ok: true, value: 2.5 });
    expect(parseCentimetres('2.5 cm')).toEqual({ ok: true, value: 2.5 });
    expect(parseCentimetres('2,55')).toEqual({ ok: false, error: 'number' });
    expect(parseCentimetres('0,4')).toEqual({ ok: false, error: 'range' });
    expect(parseCentimetres('30,1')).toEqual({ ok: false, error: 'range' });
    expect(parsePpi('72')).toEqual({ ok: true, value: 72 });
    expect(parsePpi('601')).toEqual({ ok: false, error: 'range' });
  });

  it('writes weights as forms do, never lighter than the bytes', () => {
    expect(formatBytes(196_001, 'es')).toBe('197 KB');
    expect(formatBytes(200_000, 'es')).toBe('200 KB');
    expect(formatBytes(4_200_000, 'es')).toBe('4,2 MB');
    expect(formatBytes(4_200_000, 'en')).toBe('4.2 MB');
    expect(formatBytes(12_400_000, 'en')).toBe('12 MB');
    expect(formatBytes(300, 'es')).toBe('1 KB');
  });

  it('says how much lighter only when it is lighter', () => {
    expect(percentLighter(4_200_000, 196_000)).toBe(95);
    expect(percentLighter(4_400_000, 19_000)).toBe(99);
    expect(percentLighter(100_000, 120_000)).toBeUndefined();
    expect(percentLighter(100_000, 99_900)).toBeUndefined();
  });
});

describe('geometry', () => {
  it('swaps width and height on a quarter turn, and back on two', () => {
    const photo = { width: 4000, height: 3000 };
    expect(turnSize(photo)).toEqual({ width: 3000, height: 4000 });
    expect(turnSize(turnSize(photo))).toEqual(photo);
  });

  const photo: Size = { width: 4000, height: 3000 };
  const square: Size = { width: 600, height: 600 };

  it('keeps photos under 16 MP and shrinks larger ones in proportion', () => {
    expect(workingSize(photo)).toBe(photo);
    const big = workingSize({ width: 8000, height: 6000 });
    expect(big.width * big.height).toBeLessThanOrEqual(16_000_000);
    expect(big.width / big.height).toBeCloseTo(4 / 3, 2);
    expect(big.width).toBeGreaterThan(4600);
  });

  // 4000 × 3000 photo, square frame: 3000 × 3000 at 1×, from x 500.
  it.each([
    // corner, pointer (fraction of the photo), expected rect
    ['se', { x: 0.5, y: 0.5 }, { x: 500, y: 0, width: 1500, height: 1500 }],
    ['nw', { x: 0.5, y: 0.5 }, { x: 2000, y: 1500, width: 1500, height: 1500 }],
    // Pulled further across than up: the horizontal side wins…
    ['ne', { x: 0.3, y: 0.9 }, { x: 500, y: 2300, width: 700, height: 700 }],
    // …and further up than across: the vertical one.
    ['ne', { x: 0.15, y: 0.6 }, { x: 500, y: 1800, width: 1200, height: 1200 }],
    // Past the 5× limit: the smallest frame, still anchored.
    ['sw', { x: 0.86, y: 0.01 }, { x: 2900, y: 0, width: 600, height: 600 }],
  ] as const)(
    'resizes from the %s corner, the opposite corner fixed',
    (corner, pointer, rect) => {
      const view = resizeView(photo, square, centredView, corner, pointer);
      const got = cropRect(photo, square, view);
      expect(got.x).toBeCloseTo(rect.x, 6);
      expect(got.y).toBeCloseTo(rect.y, 6);
      expect(got.width).toBeCloseTo(rect.width, 6);
      expect(got.height).toBeCloseTo(rect.height, 6);
    },
  );

  it('grows a corner only as far as the photo and 1× allow', () => {
    // A 1000 px frame at the top left, grown towards the far corner.
    const small = clampView(photo, square, {
      cx: 500 / 4000,
      cy: 1 / 6,
      zoom: 3,
    });
    expect(cropRect(photo, square, small)).toMatchObject({ x: 0, y: 0 });
    const grown = resizeView(photo, square, small, 'se', { x: 2, y: 2 });
    expect(cropRect(photo, square, grown)).toEqual({
      x: 0,
      y: 0,
      width: 3000,
      height: 3000,
    });
    // Pulling the top left corner outwards from there finds no room.
    const stuck = resizeView(photo, square, small, 'nw', { x: -1, y: -1 });
    expect(cropRect(photo, square, stuck)).toEqual(
      cropRect(photo, square, small),
    );
  });

  it('starts with the largest centred frame of the asked proportion', () => {
    expect(cropRect(photo, square, centredView)).toEqual({
      x: 500,
      y: 0,
      width: 3000,
      height: 3000,
    });
    expect(sameProportion(photo, { width: 400, height: 300 })).toBe(true);
    expect(sameProportion(photo, square)).toBe(false);
  });

  it('never lets the frame leave the photo, whatever the move or zoom', () => {
    const far = panView(photo, square, centredView, 5, -5);
    const rect = cropRect(photo, square, far);
    expect(rect.x + rect.width).toBeCloseTo(4000);
    expect(rect.y).toBe(0);
    const zoomed = zoomView(photo, square, far, 9);
    expect(zoomed.zoom).toBe(5);
    const small = cropRect(photo, square, zoomed);
    expect(small.width).toBeCloseTo(600);
    expect(small.x + small.width).toBeLessThanOrEqual(4000);
    expect(clampView(photo, square, { cx: NaN, cy: 2, zoom: 0 })).toEqual({
      cx: 0.5,
      cy: 0.5,
      zoom: 1,
    });
  });

  // A 2,5 × 3 cm frame on a 4000 × 3000 photo: 2500 × 3000 at 1×.
  it.each([
    ['centred', centredView, { x: 750, y: 0, width: 2500, height: 3000 }],
    [
      'far left',
      { cx: -1, cy: 0.5, zoom: 1 },
      { x: 0, y: 0, width: 2500, height: 3000 },
    ],
    [
      'far right',
      { cx: 2, cy: 0.5, zoom: 1 },
      { x: 1500, y: 0, width: 2500, height: 3000 },
    ],
    [
      '5× in the top-left corner',
      { cx: 0, cy: 0, zoom: 5 },
      { x: 0, y: 0, width: 500, height: 600 },
    ],
    [
      '5× in the bottom-right corner',
      { cx: 1, cy: 1, zoom: 5 },
      { x: 3500, y: 2400, width: 500, height: 600 },
    ],
    [
      'beyond 5×',
      { cx: 0.5, cy: 0.5, zoom: 50 },
      { x: 1750, y: 1200, width: 500, height: 600 },
    ],
  ] as const)(
    'frames a portrait inside a landscape photo: %s',
    (_name, view, rect) => {
      const target = { width: 295, height: 354 };
      const result = cropRect(photo, target, view);
      expect(result.x).toBeCloseTo(rect.x, 6);
      expect(result.y).toBeCloseTo(rect.y, 6);
      // 295 × 354 is not exactly 5 : 6, so sizes follow the asked proportion.
      expect(result.height).toBeCloseTo(rect.height, 6);
      expect(result.width / result.height).toBeCloseTo(295 / 354, 6);
      expect(result.x + result.width).toBeLessThanOrEqual(4000 + 1e-9);
      expect(result.y + result.height).toBeLessThanOrEqual(3000 + 1e-9);
    },
  );

  it('halves step by step on large reductions', () => {
    expect(
      halvingSteps({ width: 4000, height: 3000 }, { width: 600, height: 450 }),
    ).toEqual([
      { width: 2000, height: 1500 },
      { width: 1000, height: 750 },
    ]);
    expect(
      halvingSteps({ width: 1000, height: 750 }, { width: 600, height: 450 }),
    ).toEqual([]);
  });
});

/** Bytes grow with pixels and quality, like a real JPG encoder. */
function fakeEncoder(perPixel = 1) {
  const calls: { size: Size; quality: number }[] = [];
  const encode = (size: Size, quality: number) => {
    calls.push({ size, quality });
    return Promise.resolve({
      bytes: Math.round(size.width * size.height * (0.05 + quality) * perPixel),
    });
  };
  return { calls, encode };
}

describe('fit', () => {
  it('uses 0.95 when it already fits', async () => {
    const { encode, calls } = fakeEncoder();
    const result = await searchQuality((q) => encode(square, q), 1e9);
    expect(result).toMatchObject({ fits: true, quality: 0.95, encodings: 2 });
    expect(calls.map((c) => c.quality)).toEqual([0.3, 0.95]);
  });

  const square: Size = { width: 1000, height: 1000 };

  it('finds the highest quality that fits with at most 8 encodings', async () => {
    const { encode, calls } = fakeEncoder();
    const limit = 600_000; // fits up to quality 0.55
    const result = await searchQuality((q) => encode(square, q), limit);
    expect(calls.length).toBeLessThanOrEqual(qualityRange.maxEncodings);
    expect(result.fits).toBe(true);
    if (!result.fits) return;
    expect(result.file.bytes).toBeLessThanOrEqual(limit);
    expect(result.quality).toBeGreaterThanOrEqual(0.5);
    expect(result.quality).toBeLessThanOrEqual(0.55);
  });

  it('knows after one encoding that a size cannot fit', async () => {
    const { encode, calls } = fakeEncoder();
    const result = await searchQuality((q) => encode(square, q), 10_000);
    expect(result).toMatchObject({ fits: false, encodings: 1 });
    expect(calls).toHaveLength(1);
  });

  it('shrinks «as is» until it fits, and says it shrank', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: { width: 4000, height: 3000 },
      fixed: false,
      limitBytes: 200_000,
      encode,
    });
    expect(result.kind).toBe('fit');
    if (result.kind !== 'fit') return;
    expect(result.reduced).toBe(true);
    expect(result.file.bytes).toBeLessThanOrEqual(200_000);
    expect(result.size.width / result.size.height).toBeCloseTo(4 / 3, 2);
    expect(
      Math.max(result.size.width, result.size.height),
    ).toBeGreaterThanOrEqual(320);
  });

  it('flags a low quality below 0.50', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: square,
      fixed: true,
      limitBytes: 400_000, // fits up to 0.35
      encode,
    });
    expect(result).toMatchObject({
      kind: 'fit',
      lowQuality: true,
      reduced: false,
    });
  });

  it('never delivers a fixed size that does not fit, and proposes one', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: { width: 600, height: 600 },
      fixed: true,
      limitBytes: 20_000,
      encode,
    });
    expect(result.kind).toBe('too-big');
    if (result.kind !== 'too-big') return;
    const proposal = result.proposal;
    expect(proposal).toBeDefined();
    if (!proposal) return;
    expect(proposal.width).toBe(proposal.height);
    expect(proposal.width).toBeLessThan(600);
    // The proposal really fits at the lowest quality.
    expect((await encode(proposal, 0.3)).bytes).toBeLessThanOrEqual(20_000);
  });

  // MF-02: before, 8000 × 16 at 20 KB proposed 4811 × 10, which the size
  // fields then refused («Usa de 16 a 8000 píxeles»).
  it('never proposes a side the size fields would refuse', async () => {
    const { encode } = fakeEncoder();
    const thin = await fitPhoto({
      size: { width: 8000, height: 16 },
      fixed: true,
      limitBytes: 20_000,
      encode,
    });
    expect(thin).toMatchObject({ kind: 'too-big', proposal: undefined });

    for (const [width, height, limitBytes] of [
      [8000, 16, 40_000],
      [16, 8000, 40_000],
      [5000, 16, 20_000],
      [8000, 30, 20_000],
      [8000, 8000, 10_000],
      [600, 17, 1_000],
    ] as const) {
      const result = await fitPhoto({
        size: { width, height },
        fixed: true,
        limitBytes,
        encode,
      });
      if (result.kind === 'fit') continue;
      expect(result.kind).toBe('too-big');
      if (result.kind !== 'too-big' || !result.proposal) continue;
      const { proposal } = result;
      expect(
        Math.min(proposal.width, proposal.height),
        `${width} × ${height} → ${proposal.width} × ${proposal.height}`,
      ).toBeGreaterThanOrEqual(16);
      expect(Math.max(proposal.width, proposal.height)).toBeLessThanOrEqual(
        8000,
      );
      expect((await encode(proposal, 0.3)).bytes).toBeLessThanOrEqual(
        limitBytes,
      );
    }
  });

  it('gives up «as is» below 320 px on the long side', async () => {
    const { encode } = fakeEncoder(50);
    const result = await fitPhoto({
      size: { width: 4000, height: 3000 },
      fixed: false,
      limitBytes: 10_000,
      encode,
    });
    expect(result.kind).toBe('impossible');
  });

  it('does not make «as is» heavier than the photo when it can match it (Q8)', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: square,
      fixed: false,
      limitBytes: 10_000_000,
      originalBytes: 600_000, // 0.95 would weigh 1 000 000
      encode,
    });
    expect(result).toMatchObject({ kind: 'fit', reduced: false });
    if (result.kind !== 'fit') return;
    expect(result.file.bytes).toBeLessThanOrEqual(600_000);
    expect(result.quality).toBeGreaterThanOrEqual(qualityRange.low);
  });

  it('lets the limit rule when the photo cannot be matched at 0.50 (Q8)', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: square,
      fixed: false,
      limitBytes: 10_000_000,
      originalBytes: 300_000, // 0.50 already weighs 550 000
      encode,
    });
    expect(result).toMatchObject({
      kind: 'fit',
      quality: 0.95,
      reduced: false,
    });
  });

  it('ignores the photo’s weight for a fixed size', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: square,
      fixed: true,
      limitBytes: 10_000_000,
      originalBytes: 600_000,
      encode,
    });
    expect(result).toMatchObject({ kind: 'fit', quality: 0.95 });
  });

  it('shrinks «as is» before going below 0.50 (Q7)', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: square,
      fixed: false,
      limitBytes: 400_000, // fits at full size only up to 0.35
      encode,
    });
    expect(result).toMatchObject({
      kind: 'fit',
      reduced: true,
      lowQuality: false,
    });
    if (result.kind !== 'fit') return;
    expect(result.quality).toBeGreaterThanOrEqual(qualityRange.low);
    expect(result.file.bytes).toBeLessThanOrEqual(400_000);
  });

  it('goes below 0.50 «as is» only at 320 px, with the warning (Q7)', async () => {
    const { encode } = fakeEncoder();
    const result = await fitPhoto({
      size: { width: 4000, height: 3000 },
      fixed: false,
      limitBytes: 30_000, // 320 × 240 weighs 42 240 at 0.50
      encode,
    });
    expect(result).toMatchObject({
      kind: 'fit',
      size: { width: 320, height: 240 },
      reduced: true,
      lowQuality: true,
    });
    if (result.kind !== 'fit') return;
    expect(result.file.bytes).toBeLessThanOrEqual(30_000);
  });

  it.each([
    [200_000, 800_000, 0.45],
    [100_000, 100_000, 0.9],
    [50_000, 450_000, 0.3],
    [20_000, 2_000_000, 0.09],
  ])(
    'uses the ficha factor 0,9 × √(%s ÷ %s) = %s',
    (limit, obtained, factor) => {
      expect(reductionFactor(limit, obtained)).toBeCloseTo(factor, 10);
    },
  );

  it.each([
    [{ width: 600, height: 600 }, 20_000],
    [{ width: 295, height: 354 }, 10_000],
    [{ width: 1920, height: 1080 }, 100_000],
    [{ width: 413, height: 531 }, 15_000],
  ])(
    'proposes a size of %o that keeps the proportion and fits %s bytes',
    async (size, limit) => {
      const { encode } = fakeEncoder();
      const result = await fitPhoto({
        size,
        fixed: true,
        limitBytes: limit,
        encode,
      });
      expect(result.kind).toBe('too-big');
      if (result.kind !== 'too-big' || !result.proposal)
        throw new Error('No proposal');
      const { proposal } = result;
      expect(proposal.width).toBeLessThan(size.width);
      expect(
        Math.abs(proposal.width / proposal.height - size.width / size.height),
      ).toBeLessThan(2 / proposal.height);
      expect(
        (await encode(proposal, qualityRange.min)).bytes,
      ).toBeLessThanOrEqual(limit);
    },
  );

  it('stops when a newer change cancels the run', async () => {
    const { encode } = fakeEncoder();
    const controller = new AbortController();
    controller.abort();
    await expect(
      fitPhoto({
        size: square,
        fixed: true,
        limitBytes: 1e9,
        encode,
        signal: controller.signal,
      }),
    ).rejects.toThrow('Cancelled');
  });
});

/** A minimal JPG: SOI, a JFIF APP0, then EOI. */
const bareJpeg = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

describe('hidden data', () => {
  const example = insertSegment(
    bareJpeg,
    fictitiousExifSegment({
      model: 'Cámara de ejemplo',
      dateTime: '2026:01:01 12:00:00',
    }),
  );

  it('detects the example’s fictitious location, date and model', () => {
    expect(readHiddenData(example)).toEqual({
      location: true,
      date: true,
      device: true,
    });
    expect(hasMetadataBlocks(example)).toBe(true);
  });

  it('does not call an empty location block a location (as in a real Xiaomi photo)', () => {
    const noLatitude = example.slice();
    // GPS entry: tag 0x0002 (latitude), type 5 (rational) → tag 0x0006.
    for (let i = 0; i + 3 < noLatitude.length; i += 1) {
      if (
        noLatitude[i] === 0x00 &&
        noLatitude[i + 1] === 0x02 &&
        noLatitude[i + 2] === 0x00 &&
        noLatitude[i + 3] === 0x05
      ) {
        noLatitude[i + 1] = 0x06;
        break;
      }
    }
    expect(readHiddenData(noLatitude)).toEqual({
      location: false,
      date: true,
      device: true,
    });
  });

  it('reports nothing for a JPG without Exif, or for other formats', () => {
    expect(readHiddenData(bareJpeg)).toEqual({
      location: false,
      date: false,
      device: false,
    });
    expect(hasMetadataBlocks(bareJpeg)).toBe(false);
    expect(readHiddenData(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toEqual({
      location: false,
      date: false,
      device: false,
    });
  });

  /** An APP2 block of `length` bytes, as cameras add for colour profiles. */
  const filler = (length: number) => {
    const out = new Uint8Array(length + 4);
    out.set([0xff, 0xe2, (length + 2) >> 8, (length + 2) & 0xff]);
    return out;
  };
  /** A little-endian Exif block with only the model, «Cam», inline. */
  const littleEndianModel = new Uint8Array([
    ...[0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00],
    ...[0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00],
    ...[0x10, 0x01, 0x02, 0x00, 0x04, 0x00, 0x00, 0x00],
    ...[0x43, 0x61, 0x6d, 0x00, 0x00, 0x00, 0x00, 0x00],
  ]);

  it('reads little-endian Exif as well as big-endian', () => {
    const jpg = insertSegment(bareJpeg, littleEndianModel);
    expect(readHiddenData(jpg)).toEqual({
      location: false,
      date: false,
      device: true,
    });
    expect(hasMetadataBlocks(jpg)).toBe(true);
  });

  it('reads Exif after other blocks, but only within the first 256 KB', () => {
    const near = insertSegment(
      bareJpeg,
      new Uint8Array([...filler(60_000), ...littleEndianModel]),
    );
    expect(readHiddenData(near).device).toBe(true);
    const blocks = Array.from({ length: 5 }, () => [...filler(65_000)]).flat();
    const far = insertSegment(
      bareJpeg,
      new Uint8Array([...blocks, ...littleEndianModel]),
    );
    expect(far.length).toBeGreaterThan(256 * 1024);
    expect(readHiddenData(far)).toEqual({
      location: false,
      date: false,
      device: false,
    });
  });

  it('ignores damaged or truncated blocks without an error', () => {
    for (let cut = 4; cut < example.length; cut += 7) {
      expect(() => readHiddenData(example.subarray(0, cut))).not.toThrow();
    }
    const damaged = example.slice();
    // Break the TIFF byte-order mark.
    damaged[bareJpeg.length - 2 + 10 + 0] = 0x00;
    expect(() => readHiddenData(damaged)).not.toThrow();
    const garbage = new Uint8Array(4096).map((_, i) => (i * 37) % 256);
    garbage.set([0xff, 0xd8, 0xff, 0xe1, 0x10, 0x00]);
    expect(() => readHiddenData(garbage)).not.toThrow();
  });
});
