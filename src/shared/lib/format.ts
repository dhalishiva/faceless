export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const megabytes = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
export function formatMegabytes(bytes: number): string {
  return `${megabytes.format(bytes / 1_000_000)} MB`;
}
