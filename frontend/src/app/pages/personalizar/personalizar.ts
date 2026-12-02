import { Component, inject } from '@angular/core';
import { EstiloVisual, ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-personalizar',
  templateUrl: './personalizar.html',
  styleUrl: './personalizar.scss',
})
export class Personalizar {
  readonly themeService = inject(ThemeService);

  escolherEstilo(estilo: EstiloVisual): void {
    this.themeService.setEstilo(estilo);
  }

  escolherAparencia(escuro: boolean): void {
    this.themeService.setDark(escuro);
  }
}
