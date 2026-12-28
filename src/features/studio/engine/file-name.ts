/** A safe file name from the headline: "My flat? Haunted!" becomes "my-flat-haunted". */
function slugFrom(headline: string): string {
  const slug = headline
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || 'storyloop-video';
}

export function videoFileName(headline: string, part: { index: number; count: number }): string {
  const suffix = part.count > 1 ? `-part-${part.index + 1}` : '';
  return `${slugFrom(headline)}${suffix}.mp4`;
}

export function thumbnailFileName(headline: string): string {
  return `${slugFrom(headline)}-thumbnail.jpg`;
}
