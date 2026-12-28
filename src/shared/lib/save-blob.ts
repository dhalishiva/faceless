const RELEASE_AFTER_MS = 60_000;

/** Starts a download for a file made on the page. */
export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the file after the click returns, so release it later.
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
}
