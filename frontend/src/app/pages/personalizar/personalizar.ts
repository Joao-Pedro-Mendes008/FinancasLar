import { Component, inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../services/auth.service';
import { EstiloVisual, ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-personalizar',
  templateUrl: './personalizar.html',
  styleUrl: './personalizar.scss',
})
export class Personalizar {
  readonly themeService = inject(ThemeService);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  escolherEstilo(estilo: EstiloVisual): void {
    this.themeService.setEstilo(estilo);
    this.salvarPreferenciasNoServidor();
  }

  escolherAparencia(escuro: boolean): void {
    this.themeService.setDark(escuro);
    this.salvarPreferenciasNoServidor();
  }

  private salvarPreferenciasNoServidor(): void {
    this.authService
      .atualizarTema(this.themeService.estilo(), this.themeService.isDark())
      .subscribe({
        error: () => {
          this.toastr.error('Não foi possível salvar a preferência no servidor.');
        },
      });
  }
}
