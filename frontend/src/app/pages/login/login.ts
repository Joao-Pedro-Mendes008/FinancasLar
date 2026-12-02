import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { DefaultLoginLayout } from '../../components/default-login-layout/default-login-layout';
import { PrimaryInput } from '../../components/primary-input/primary-input';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  imports: [DefaultLoginLayout, ReactiveFormsModule, PrimaryInput],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  private readonly themeService = inject(ThemeService);
  loginForm: FormGroup;
  carregando = false;
  mostrarAjudaSenha = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private toastService: ToastrService,
  ) {
    this.loginForm = new FormGroup({
      email: new FormControl('', [Validators.required, Validators.email]),
      password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    });
  }

  ngOnInit(): void {
    this.themeService.resetarEstilo();
  }

  submit(): void {
    if (this.loginForm.invalid || this.carregando) {
      return;
    }

    this.carregando = true;
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: (res) => {
        this.carregando = false;
        this.themeService.setEstilo(res.temaVisual ?? 'padrao');
        this.themeService.setDark(Boolean(res.modoEscuro));
        this.toastService.success('Login realizado com sucesso!');
        this.router.navigate(['/painel']);
      },
      error: (err) => {
        this.carregando = false;
        const msg =
          err?.error?.message ||
          (err?.status === 0
            ? 'Não foi possível conectar ao servidor.'
            : 'E-mail ou senha inválidos.');
        this.toastService.error(msg);
      },
    });
  }

  alternarAjudaSenha(): void {
    this.mostrarAjudaSenha = !this.mostrarAjudaSenha;
  }

  navigate(): void {
    this.router.navigate(['/signup']);
  }
}
