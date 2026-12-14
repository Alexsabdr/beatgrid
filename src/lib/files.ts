/** Saves a blob under a name through a temporary link; the URL is freed once the browser has it. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A file name from a beat's name: no characters that file systems refuse. */
export function fileName(name: string, ext: string) {
  const base =
    name
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'beat';
  return `${base}.${ext}`;
}
