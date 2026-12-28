import { CAPTION_FONTS, HIGHLIGHT_COLOURS } from '@/config/captions';
import { Slider } from '@/shared/components/Slider';
import { LIMITS, type CaptionSettings } from '../project';

interface CaptionPanelProps {
  captions: CaptionSettings;
  onChange: (captions: CaptionSettings) => void;
}

export function CaptionPanel({ captions, onChange }: CaptionPanelProps) {
  const set = (patch: Partial<CaptionSettings>) => onChange({ ...captions, ...patch });
  return (
    <section className="panel" aria-labelledby="captions-title">
      <h2 id="captions-title">Captions</h2>
      <fieldset>
        <legend>Font</legend>
        <div className="font-grid">
          {CAPTION_FONTS.map(({ id, name, family, weight, uppercase }) => (
            <label key={id} className="font-choice">
              <input type="radio" name="font" value={id} checked={captions.font === id} onChange={() => set({ font: id })} />
              <span style={{ fontFamily: `"${family}"`, fontWeight: weight, textTransform: uppercase ? 'uppercase' : 'none' }}>
                {name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Highlight for the spoken word</legend>
        <div className="swatches">
          {HIGHLIGHT_COLOURS.map(({ id, name, value }) => (
            <label key={id} className="swatch" title={name}>
              <input
                type="radio"
                name="highlight"
                value={id}
                aria-label={name}
                checked={captions.highlight === id}
                onChange={() => set({ highlight: id })}
              />
              <span style={{ background: value }} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="slider-grid">
        <Slider label="Words on screen" {...LIMITS.wordsShown} value={captions.wordsShown} format={(v) => (v === 1 ? '1 word' : `Up to ${v}`)} onChange={(wordsShown) => set({ wordsShown })} />
        <Slider label="Size" {...LIMITS.captionSize} value={captions.size} format={(v) => `${v}%`} onChange={(size) => set({ size })} />
        <Slider label="Height on screen" {...LIMITS.captionY} value={captions.y} format={(v) => (v < 40 ? 'Upper' : v > 60 ? 'Lower' : 'Middle')} onChange={(y) => set({ y })} />
      </div>
    </section>
  );
}
