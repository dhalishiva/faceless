import { setTheme, useTheme } from '@/shared/lib/theme';

export function ThemeToggle() {
  const next = useTheme() === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${next} mode`;
  return (
    <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={() => setTheme(next)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {next === 'dark' ? (
          <path className="solid" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z" />
        ) : (
          <>
            <circle className="solid" cx="12" cy="12" r="4.2" />
            <path d="M12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M5.3 18.700l1.4-1.400M17.3 6.700l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  );
}
