import { BACKGROUNDS } from '@/config/backgrounds';

interface BackgroundPanelProps {
  selectedId: string;
  onChange: (id: string) => void;
}

export function BackgroundPanel({ selectedId, onChange }: BackgroundPanelProps) {
  return (
    <section className="panel" aria-labelledby="background-title">
      <h2 id="background-title">Background</h2>
      <div className="clip-grid" role="radiogroup" aria-labelledby="background-title">
        {BACKGROUNDS.map((background) => (
          <label key={background.id} className="clip">
            <input
              type="radio"
              name="background"
              value={background.id}
              checked={background.id === selectedId}
              onChange={() => onChange(background.id)}
            />
            <img src={background.poster} alt="" width={360} height={640} loading="lazy" decoding="async" />
            <span>{background.name}</span>
          </label>
        ))}
      </div>
    </section>
  );
}
