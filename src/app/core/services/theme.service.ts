import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';

export type AemudTheme = 'light' | 'dark';

const STORAGE_KEY = 'aemud-theme';

/**
 * Manages the application Light/Dark theme via `[data-theme]` on `<html>`
 * and persists user preference in `localStorage`.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly theme = signal<AemudTheme>(this.resolveInitialTheme());

  constructor() {
    effect(() => {
      const activeTheme = this.theme();
      const root = this.document.documentElement;
      root.setAttribute('data-theme', activeTheme);
      root.style.colorScheme = activeTheme;

      try {
        localStorage.setItem(STORAGE_KEY, activeTheme);
      } catch {
        // Ignore storage quota or private mode errors.
      }
    });
  }

  setTheme(theme: AemudTheme): void {
    this.theme.set(theme);
  }

  toggleTheme(): void {
    this.theme.update(current => (current === 'light' ? 'dark' : 'light'));
  }

  private resolveInitialTheme(): AemudTheme {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage access errors.
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }

    return 'light';
  }
}
