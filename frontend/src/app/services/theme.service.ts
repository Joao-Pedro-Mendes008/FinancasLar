import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'financaslar_theme';
const STYLE_KEY = 'financaslar_style';

export type EstiloVisual = 'padrao' | 'mojangles';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  readonly isDark = signal<boolean>(false);
  readonly estilo = signal<EstiloVisual>('padrao');

  constructor() {
    this.initTheme();
  }

  initTheme(): void {
    this.applyTheme(this.readSaved(THEME_KEY) === 'dark');
    this.applyEstilo(this.readSaved(STYLE_KEY) === 'mojangles' ? 'mojangles' : 'padrao');
  }

  toggle(): void {
    this.setDark(!this.isDark());
  }

  setDark(dark: boolean): void {
    this.applyTheme(dark);
    this.save(THEME_KEY, dark ? 'dark' : 'light');
  }

  setEstilo(estilo: EstiloVisual): void {
    this.applyEstilo(estilo);
    this.save(STYLE_KEY, estilo);
  }

  private applyTheme(dark: boolean): void {
    this.isDark.set(dark);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('dark-theme', dark);
      root.style.colorScheme = dark ? 'dark' : 'light';
    }
  }

  private applyEstilo(estilo: EstiloVisual): void {
    this.estilo.set(estilo);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('theme-mojangles', estilo === 'mojangles');
    }
  }

  private readSaved(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private save(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }
}
