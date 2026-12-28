/** A safe file name from the headline: "My flat? Haunted!" becomes "my-flat-haunted". */
export function videoFileName(headline: string, part: { index: number; count: number }): string {
  const slug = headline
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  const suffix = part.count > 1 ? `-part-${part.index + 1}` : '';
  return `${slug || 'storyloop-video'}${suffix}.mp4`;
}
