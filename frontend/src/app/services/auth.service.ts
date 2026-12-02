import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { getApiBaseUrl } from '../core/api-config';
import { EstiloVisualApi, LoginResponse, Usuario } from './types/api.types';

const TOKEN_KEY = 'financaslar_token';
const USER_KEY = 'financaslar_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly baseUrl = getApiBaseUrl();
  private readonly usuarioSignal = signal<Usuario | null>(this.carregarUsuarioSalvo());

  readonly usuario = this.usuarioSignal.asReadonly();
  readonly primeiroNome = computed(() => {
    const nome = this.usuarioSignal()?.nome?.trim();
    return nome ? nome.split(/\s+/)[0] : '';
  });

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/api/auth/login`, { email, senha })
      .pipe(
        tap((res) => {
          sessionStorage.setItem(TOKEN_KEY, res.token);
          const usuario: Usuario = {
            id: res.id,
            nome: res.nome,
            email: res.email,
            scoreCredito: res.scoreCredito ?? 0,
            temaVisual: res.temaVisual ?? 'padrao',
            modoEscuro: Boolean(res.modoEscuro),
          };
          this.salvarUsuario(usuario);
        }),
      );
  }

  registrar(nome: string, email: string, senha: string): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.baseUrl}/api/usuarios/registrar`, {
      nome,
      email,
      senha,
    });
  }

  buscarPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.baseUrl}/api/usuarios/me`).pipe(
      tap((usuario) => this.salvarUsuario(usuario)),
    );
  }

  atualizarScore(scoreCredito: number): Observable<Usuario> {
    return this.http
      .patch<Usuario>(`${this.baseUrl}/api/usuarios/score`, { scoreCredito })
      .pipe(tap((usuario) => this.salvarUsuario(usuario)));
  }

  atualizarTema(temaVisual: EstiloVisualApi, modoEscuro: boolean): Observable<Usuario> {
    return this.http
      .patch<Usuario>(`${this.baseUrl}/api/usuarios/tema`, { temaVisual, modoEscuro })
      .pipe(tap((usuario) => this.salvarUsuario(usuario)));
  }

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }
    if (this.tokenExpirado(token)) {
      this.limparSessao();
      return false;
    }
    return true;
  }

  logout(redirecionar = true): void {
    this.limparSessao();
    if (redirecionar) {
      this.router.navigate(['/login']);
    }
  }

  private limparSessao(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.usuarioSignal.set(null);
  }

  private salvarUsuario(usuario: Usuario): void {
    sessionStorage.setItem(USER_KEY, JSON.stringify(usuario));
    this.usuarioSignal.set(usuario);
  }

  private carregarUsuarioSalvo(): Usuario | null {
    try {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }

  private tokenExpirado(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return true;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      if (!payload.exp) {
        return false;
      }
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  }
}
