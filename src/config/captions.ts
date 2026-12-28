export const CAPTION_FONTS = [
  { id: 'montserrat', name: 'Montserrat', family: 'Montserrat', weight: 900, uppercase: true },
  { id: 'rubik', name: 'Rubik', family: 'Rubik Variable', weight: 900, uppercase: false },
  { id: 'anton', name: 'Anton', family: 'Anton', weight: 400, uppercase: true },
  { id: 'bangers', name: 'Bangers', family: 'Bangers', weight: 400, uppercase: true },
] as const;
export type CaptionFontId = (typeof CAPTION_FONTS)[number]['id'];
export type CaptionFont = (typeof CAPTION_FONTS)[number];

export const HIGHLIGHT_COLOURS = [
  { id: 'yellow', name: 'Yellow', value: '#FFE500' },
  { id: 'green', name: 'Green', value: '#3DFF7C' },
  { id: 'sky', name: 'Sky blue', value: '#4FD8FF' },
  { id: 'pink', name: 'Pink', value: '#FF6BC1' },
  { id: 'red', name: 'Red', value: '#FF4B3E' },
  { id: 'white', name: 'None', value: '#FFFFFF' },
] as const;
export type HighlightId = (typeof HIGHLIGHT_COLOURS)[number]['id'];

export function getCaptionFont(id: CaptionFontId): CaptionFont {
  return CAPTION_FONTS.find((font) => font.id === id) ?? CAPTION_FONTS[0];
}
export function getHighlightColour(id: HighlightId): string {
  return (HIGHLIGHT_COLOURS.find((colour) => colour.id === id) ?? HIGHLIGHT_COLOURS[0]).value;
}
