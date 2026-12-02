import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { Signup } from './signup';

describe('Signup', () => {
  let component: Signup;
  let fixture: ComponentFixture<Signup>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Signup],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideToastr(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should enforce matching passwords', () => {
    expect(component).toBeTruthy();

    component.signupForm.setValue({
      name: 'Maria Silva',
      email: 'maria@financaslar.com',
      password: 'segredo123',
      passwordConfirm: 'outrasenha',
    });
    expect(component.signupForm.valid).toBe(false);
    expect(component.signupForm.hasError('senhasDiferentes')).toBe(true);

    component.signupForm.patchValue({ passwordConfirm: 'segredo123' });
    expect(component.signupForm.valid).toBe(true);
  });
});
