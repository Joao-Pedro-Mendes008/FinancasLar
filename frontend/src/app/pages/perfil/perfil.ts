import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-perfil',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil implements OnInit {
  salvando = signal(false);
  scoreForm: FormGroup;

  readonly scoreAtual = computed(() => this.authService.usuario()?.scoreCredito ?? 0);

  readonly faixaScore = computed(() => {
    const s = this.scoreAtual();
    if (s >= 801) return { nome: 'Excelente', classe: 'excelente' };
    if (s >= 601) return { nome: 'Bom', classe: 'bom' };
    if (s >= 301) return { nome: 'Regular', classe: 'regular' };
    return { nome: 'Baixo', classe: 'baixo' };
  });

  constructor(
    public authService: AuthService,
    private toastr: ToastrService,
  ) {
    this.scoreForm = new FormGroup({
      scoreCredito: new FormControl<number>(this.scoreAtual(), [
        Validators.required,
        Validators.min(0),
        Validators.max(1000),
      ]),
    });
  }

  ngOnInit(): void {
    this.authService.buscarPerfil().subscribe({
      next: (usuario) => {
        this.scoreForm.patchValue({ scoreCredito: usuario.scoreCredito ?? 0 });
      },
      error: () => {
        // Error handled cleanly by interceptor if 401
      },
    });
  }

  atualizarInput(valor: number): void {
    const clamped = Math.max(0, Math.min(1000, Math.round(Number(valor) || 0)));
    this.scoreForm.patchValue({ scoreCredito: clamped });
  }

  salvarScore(): void {
    if (this.scoreForm.invalid || this.salvando()) {
      return;
    }

    const score = Math.round(Number(this.scoreForm.value.scoreCredito));
    this.salvando.set(true);

    this.authService.atualizarScore(score).subscribe({
      next: () => {
        this.salvando.set(false);
        this.toastr.success('Score de crédito atualizado!');
      },
      error: (err) => {
        this.salvando.set(false);
        this.toastr.error(err?.error?.message || 'Erro ao atualizar score.');
      },
    });
  }
}
