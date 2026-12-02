import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell implements OnInit {
  readonly themeService = inject(ThemeService);
  menuAberto = signal(false);

  constructor(public authService: AuthService) {}

  ngOnInit(): void {
    this.authService.buscarPerfil().subscribe({
      error: () => {
        // Interceptor handles 401; transient errors keep cached user info
      },
    });
  }

  alternarMenu(): void {
    this.menuAberto.update((v) => !v);
  }

  fecharMenu(): void {
    this.menuAberto.set(false);
  }

  sair(): void {
    this.authService.logout(true);
  }
}
