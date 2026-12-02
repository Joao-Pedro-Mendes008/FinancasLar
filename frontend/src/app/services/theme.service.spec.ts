import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark-theme', 'theme-mojangles', 'theme-frutiger-aero');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark-theme', 'theme-mojangles', 'theme-frutiger-aero');
  });

  it('should toggle dark theme and persist in localStorage', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.isDark()).toBe(false);

    service.toggle();
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('financaslar_theme')).toBe('dark');

    service.toggle();
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false);
    expect(localStorage.getItem('financaslar_theme')).toBe('light');
  });

  it('should switch between mojangles, frutiger-aero and padrao independently from dark mode', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.estilo()).toBe('padrao');

    service.setEstilo('mojangles');
    service.setDark(true);
    const root = document.documentElement.classList;
    expect(root.contains('theme-mojangles')).toBe(true);
    expect(root.contains('theme-frutiger-aero')).toBe(false);
    expect(root.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('financaslar_style')).toBe('mojangles');

    service.setEstilo('frutiger-aero');
    expect(root.contains('theme-mojangles')).toBe(false);
    expect(root.contains('theme-frutiger-aero')).toBe(true);
    expect(root.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('financaslar_style')).toBe('frutiger-aero');

    service.resetarEstilo();
    expect(service.estilo()).toBe('padrao');
    expect(root.contains('theme-mojangles')).toBe(false);
    expect(root.contains('theme-frutiger-aero')).toBe(false);
    expect(root.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('financaslar_style')).toBe('padrao');
  });
});
