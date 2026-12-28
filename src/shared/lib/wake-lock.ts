/** Keeps the screen on during long work, since phones suspend pages when it sleeps. */
export async function withWakeLock<T>(work: () => Promise<T>): Promise<T> {
  let lock: WakeLockSentinel | null = null;
  try {
    lock = (await navigator.wakeLock?.request('screen')) ?? null;
  } catch {
    // Refused on low battery or unsupported. The work itself does not depend on it.
  }
  try {
    return await work();
  } finally {
    await lock?.release().catch(() => undefined);
  }
}
