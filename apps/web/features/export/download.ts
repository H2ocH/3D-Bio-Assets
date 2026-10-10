'use client';
/**
 * Download helper. Prefers File System Access API (showSaveFilePicker) for
 * native save dialogs on Chromium; falls back to a hidden `<a download>`.
 */

interface SaveOptions {
  suggestedName: string;
  mimeType: string;
  description?: string;
}

const EXT_FROM_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'video/mp4': '.mp4',
  'model/gltf-binary': '.glb',
};

interface FilePickerType {
  description?: string;
  accept: Record<string, string[]>;
}
interface FilePickerOptions {
  suggestedName?: string;
  types?: FilePickerType[];
}
interface FileWithWrite {
  createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
}

export async function saveBlob(blob: Blob, opts: SaveOptions): Promise<void> {
  const ext = EXT_FROM_MIME[opts.mimeType] ?? '';
  const suggested = opts.suggestedName.endsWith(ext)
    ? opts.suggestedName
    : opts.suggestedName + ext;

  const w = window as unknown as {
    showSaveFilePicker?: (opts: FilePickerOptions) => Promise<FileWithWrite>;
  };

  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: suggested,
        types: [
          {
            description: opts.description ?? opts.mimeType,
            accept: { [opts.mimeType]: [ext] },
          },
        ],
      });
      const stream = await handle.createWritable();
      await stream.write(blob);
      await stream.close();
      return;
    } catch (e) {
      // User cancelled or picker unavailable — fall through to anchor.
      if ((e as { name?: string }).name === 'AbortError') return;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggested;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke on the next tick so the download has time to kick off.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
