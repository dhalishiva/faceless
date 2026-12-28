import { MODEL } from '@/config/model';

export class ModelDownloadError extends Error {
  constructor(readonly reason: 'network' | 'integrity') {
    super(`Voice model download failed: ${reason}`);
    this.name = 'ModelDownloadError';
  }
}

async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(MODEL.cacheName);
  } catch {
    // Private windows can block storage. The model then downloads on each visit.
    return null;
  }
}

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Returns the voice model, from this browser's cache when it is already there. */
export async function loadModel(
  onProgress: (loaded: number, total: number) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  const cache = await openCache();
  const cached = await cache?.match(MODEL.url);
  if (cached) return new Uint8Array(await cached.arrayBuffer());

  let response: Response;
  try {
    response = await fetch(MODEL.url, { credentials: 'omit' });
  } catch {
    throw new ModelDownloadError('network');
  }
  if (!response.ok || !response.body) throw new ModelDownloadError('network');

  const total = Number(response.headers.get('content-length')) || MODEL.bytes;
  const parts: Uint8Array[] = [];
  let loaded = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      onProgress(Math.min(loaded, total), total);
    }
  } catch {
    throw new ModelDownloadError('network');
  }

  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  if ((await sha256(bytes)) !== MODEL.sha256) throw new ModelDownloadError('integrity');

  try {
    await cache?.put(MODEL.url, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } }));
  } catch {
    // Out of storage: the voice still works, it just will not be remembered.
  }
  return bytes;
}
