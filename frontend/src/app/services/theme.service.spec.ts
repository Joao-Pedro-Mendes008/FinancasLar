import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark-theme', 'theme-mojangles');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark-theme', 'theme-mojangles');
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

  it('should switch visual style independently from light/dark mode', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.estilo()).toBe('padrao');

    service.setEstilo('mojangles');
    service.setDark(true);
    const root = document.documentElement.classList;
    expect(root.contains('theme-mojangles')).toBe(true);
    expect(root.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('financaslar_style')).toBe('mojangles');

    service.setEstilo('padrao');
    expect(root.contains('theme-mojangles')).toBe(false);
    expect(root.contains('dark-theme')).toBe(true);
  });
});
