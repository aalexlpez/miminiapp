/**
 * What a chosen file is, from its first bytes and, failing that, its type and
 * name (ficha, «Tipos admitidos»).
 */
export type FileKind = 'pdf' | 'jpg' | 'png' | 'webp' | 'heic' | 'other';

const ascii = (head: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...head.subarray(from, to));

export function detectKind(head: Uint8Array, type = '', name = ''): FileKind {
  // A picture's signature at the very start wins: a photo may quote «%PDF-»
  // in a comment or its XMP within its first bytes.
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpg';
  if (ascii(head, 1, 4) === 'PNG' && head[0] === 0x89) return 'png';
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 12) === 'WEBP')
    return 'webp';
  // %PDF may follow a little junk; readers accept it within the first 1 KB.
  if (ascii(head, 0, Math.min(head.length, 1024)).includes('%PDF-'))
    return 'pdf';
  if (
    ascii(head, 4, 8) === 'ftyp' &&
    /^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(ascii(head, 8, 12))
  )
    return 'heic';
  if (/^image\/hei[cf]$/i.test(type) || /\.hei[cf]$/i.test(name)) return 'heic';
  return 'other';
}

/** The name without its extension, for output names (ficha, «Nombres de archivo»). */
export function baseName(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}
