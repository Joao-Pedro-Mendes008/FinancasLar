import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { ThemeService } from '../../services/theme.service';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    localStorage.setItem('financaslar_style', 'mojangles');
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideToastr(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark-theme', 'theme-mojangles', 'theme-frutiger-aero');
  });

  it('should create, validate form, and reset visual style to padrao', () => {
    expect(component).toBeTruthy();
    const themeService = TestBed.inject(ThemeService);
    expect(themeService.estilo()).toBe('padrao');
    expect(component.loginForm.valid).toBe(false);

    component.loginForm.setValue({
      email: 'teste@financaslar.com',
      password: 'segredo123',
    });
    expect(component.loginForm.valid).toBe(true);
  });
});
