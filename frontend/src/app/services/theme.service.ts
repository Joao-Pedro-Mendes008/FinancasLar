import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'financaslar_theme';
const STYLE_KEY = 'financaslar_style';

export type EstiloVisual = 'padrao' | 'mojangles' | 'frutiger-aero';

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
    const savedEstilo = this.readSaved(STYLE_KEY);
    const estiloValido: EstiloVisual =
      savedEstilo === 'mojangles' || savedEstilo === 'frutiger-aero' ? savedEstilo : 'padrao';
    this.applyEstilo(estiloValido);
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

  resetarEstilo(): void {
    this.setEstilo('padrao');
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
      const classes = document.documentElement.classList;
      classes.toggle('theme-mojangles', estilo === 'mojangles');
      classes.toggle('theme-frutiger-aero', estilo === 'frutiger-aero');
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
