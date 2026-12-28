import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom has no canvas, media or font loading. The studio must still render.
vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
Object.defineProperty(document, 'fonts', { value: { load: () => Promise.resolve([]) } });
URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => undefined;
