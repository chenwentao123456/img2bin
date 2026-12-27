import JSZip from 'jszip';

export interface ZipEntry {
  name: string;
  buffer: ArrayBuffer;
}

/**
 * Ensures unique filenames inside a ZIP archive when multiple uploads share
 * the same base name.
 */
export function deduplicateNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((raw) => {
    const count = seen.get(raw.toLowerCase()) ?? 0;
    seen.set(raw.toLowerCase(), count + 1);
    if (count === 0) return raw;
    const dot = raw.lastIndexOf('.');
    if (dot > 0) {
      return `${raw.slice(0, dot)}_${count}${raw.slice(dot)}`;
    }
    return `${raw}_${count}`;
  });
}

export async function createBinZip(entries: ZipEntry[]): Promise<Blob> {
  const zip = new JSZip();
  const uniqueNames = deduplicateNames(entries.map((e) => e.name));
  entries.forEach((entry, idx) => {
    zip.file(uniqueNames[idx], entry.buffer);
  });
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerBufferDownload(
  buffer: ArrayBuffer,
  filename: string
): void {
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  triggerBlobDownload(blob, filename);
}
