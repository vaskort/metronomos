import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

// The app persists its settings; without this, one test's tempo leaks into
// the next.
beforeEach(() => window.localStorage.clear());

// antd's responsive components read matchMedia on mount; jsdom has no impl.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});
