import { VOICE_GROUPS } from '@/config/voices';
import { Slider } from '@/shared/components/Slider';
import { LIMITS, type VoiceSettings } from '../project';

interface VoicePanelProps {
  voice: VoiceSettings;
  busy: boolean;
  sampleUrl: string | null;
  onChange: (voice: VoiceSettings) => void;
  onSample: () => void;
}

export function VoicePanel({ voice, busy, sampleUrl, onChange, onSample }: VoicePanelProps) {
  const set = (patch: Partial<VoiceSettings>) => onChange({ ...voice, ...patch });
  return (
    <section className="panel" aria-labelledby="voice-title">
      <h2 id="voice-title">Voice</h2>
      <div className="voice-row">
        <div className="field">
          <label htmlFor="voice">Narrator</label>
          <select id="voice" value={voice.id} onChange={(event) => set({ id: event.currentTarget.value })}>
            {VOICE_GROUPS.map(({ label, voices }) => (
              <optgroup key={label} label={label}>
                {voices.map(({ id, name, description }) => (
                  <option key={id} value={id}>{`${name}: ${description}`}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <button type="button" className="button button-secondary" disabled={busy} onClick={onSample}>
          Hear a sample
        </button>
      </div>
      {sampleUrl && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- the sample sentence is fixed and shown below
        <audio key={sampleUrl} className="sample" src={sampleUrl} controls autoPlay aria-label="Voice sample" />
      )}
      <div className="slider-grid">
        <Slider label="Speed" {...LIMITS.speed} value={voice.speed} format={(v) => `${v.toFixed(2)}×`} onChange={(speed) => set({ speed })} />
        <Slider
          label="Pitch"
          {...LIMITS.pitch}
          value={voice.pitch}
          format={(v) => (v === 0 ? 'Natural' : `${v > 0 ? '+' : '−'}${Math.abs(v)}`)}
          onChange={(pitch) => set({ pitch })}
        />
        <Slider label="Pause between paragraphs" {...LIMITS.pause} value={voice.pause} format={(v) => `${v.toFixed(2)} s`} onChange={(pause) => set({ pause })} />
        <Slider label="Volume" {...LIMITS.volume} value={voice.volume} format={(v) => `${v}%`} onChange={(volume) => set({ volume })} />
      </div>
    </section>
  );
}
