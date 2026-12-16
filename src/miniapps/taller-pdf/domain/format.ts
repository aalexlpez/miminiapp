/** Bytes as people read them: «196 KB», «4,2 MB» (as in Minifoto, repeated on purpose). */
export function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1_000_000) {
    const mb = bytes / 1_000_000;
    return `${mb.toLocaleString(locale, {
      maximumFractionDigits: mb < 10 ? 1 : 0,
      minimumFractionDigits: mb < 10 ? 1 : 0,
    })} MB`;
  }
  return `${Math.max(1, Math.ceil(bytes / 1000)).toLocaleString(locale)} KB`;
}
