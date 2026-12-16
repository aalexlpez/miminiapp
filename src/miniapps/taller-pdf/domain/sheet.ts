/**
 * Where a photo goes on its page (ficha, «Hoja para fotos», D-T4). All sizes
 * are PDF points (1/72 in). The photo is fitted whole and centred, never cropped.
 */
export type SheetSize = 'letter' | 'a4' | 'photo';

export interface SheetOptions {
  readonly size: SheetSize;
  /** 1 cm when true, none when false. */
  readonly margin: boolean;
}

export interface Placement {
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const POINTS_PER_CM = 72 / 2.54;
/** Letter is 8.5 × 11 in; A4 is 210 × 297 mm. Portrait. */
export const SHEETS = {
  letter: { width: 612, height: 792 },
  a4: { width: (21 * 72) / 2.54, height: (29.7 * 72) / 2.54 },
} as const;
/**
 * «Como la foto»: the photo's proportion with Letter's long side (proposal
 * pending the owner's answer to Q10 of TP-01; a photo's own density would give
 * sheets of a metre for phone photos).
 */
export const PHOTO_LONG_SIDE = SHEETS.letter.height;

export const defaultSheet: SheetOptions = { size: 'letter', margin: true };

export function placePhoto(
  imageWidth: number,
  imageHeight: number,
  options: SheetOptions = defaultSheet,
): Placement {
  if (!(imageWidth > 0 && imageHeight > 0)) {
    throw new RangeError('Image size must be positive');
  }
  const margin = options.margin ? POINTS_PER_CM : 0;
  const sheet =
    options.size === 'photo'
      ? {
          width:
            (PHOTO_LONG_SIDE * Math.min(imageWidth, imageHeight)) /
            Math.max(imageWidth, imageHeight),
          height: PHOTO_LONG_SIDE,
        }
      : SHEETS[options.size];
  const landscape = imageWidth > imageHeight;
  const pageWidth = landscape ? sheet.height : sheet.width;
  const pageHeight = landscape ? sheet.width : sheet.height;
  const scale = Math.min(
    (pageWidth - 2 * margin) / imageWidth,
    (pageHeight - 2 * margin) / imageHeight,
  );
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
    width,
    height,
  };
}
