import { Component } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { DefaultLoginLayout } from '../../components/default-login-layout/default-login-layout';
import { PrimaryInput } from '../../components/primary-input/primary-input';
import { AuthService } from '../../services/auth.service';

function senhasCoincidem(group: AbstractControl): ValidationErrors | null {
  const senha = group.get('password')?.value;
  const confirmacao = group.get('passwordConfirm')?.value;
  if (!senha || !confirmacao) {
    return null;
  }
  return senha === confirmacao ? null : { senhasDiferentes: true };
}

@Component({
  imports: [DefaultLoginLayout, ReactiveFormsModule, PrimaryInput],
  selector: 'app-signup',
  styleUrl: './signup.scss',
  templateUrl: './signup.html',
})
export class Signup {
  signupForm: FormGroup;
  carregando = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private toastService: ToastrService,
  ) {
    this.signupForm = new FormGroup(
      {
        name: new FormControl('', [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(100),
        ]),
        email: new FormControl('', [Validators.required, Validators.email]),
        password: new FormControl('', [
          Validators.required,
          Validators.minLength(6),
          Validators.maxLength(72),
        ]),
        passwordConfirm: new FormControl('', [Validators.required, Validators.minLength(6)]),
      },
      { validators: senhasCoincidem },
    );
  }

  submit(): void {
    if (this.signupForm.invalid || this.carregando) {
      return;
    }

    this.carregando = true;
    const { name, email, password } = this.signupForm.value;

    this.authService.registrar(name, email, password).subscribe({
      next: () => {
        this.carregando = false;
        this.toastService.success('Conta criada com sucesso! Faça seu login.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.carregando = false;
        const msg =
          err?.error?.message ||
          (err?.status === 0
            ? 'Não foi possível conectar ao servidor.'
            : 'Não foi possível criar a conta. Verifique os dados.');
        this.toastService.error(msg);
      },
    });
  }

  navigate(): void {
    this.router.navigate(['/login']);
  }
}
