import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'financaslar_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  readonly isDark = signal<boolean>(false);

  constructor() {
    this.initTheme();
  }

  initTheme(): void {
    const saved = this.readSavedTheme();
    const dark = saved === 'dark';
    this.applyTheme(dark);
  }

  toggle(): void {
    const next = !this.isDark();
    this.applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }

  private applyTheme(dark: boolean): void {
    this.isDark.set(dark);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('dark-theme', dark);
      root.style.colorScheme = dark ? 'dark' : 'light';
    }
  }

  private readSavedTheme(): string | null {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }
}
