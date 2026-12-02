import { Routes } from '@angular/router';
import { AppShell } from './components/app-shell/app-shell';
import { authGuard, guestGuard } from './core/auth.guard';
import { Alertas } from './pages/alertas/alertas';
import { Login } from './pages/login/login';
import { Painel } from './pages/painel/painel';
import { Perfil } from './pages/perfil/perfil';
import { Personalizar } from './pages/personalizar/personalizar';
import { Signup } from './pages/signup/signup';
import { Sobre } from './pages/sobre/sobre';
import { Transacoes } from './pages/transacoes/transacoes';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
  },
  {
    path: 'signup',
    component: Signup,
    canActivate: [guestGuard],
  },
  {
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      { path: 'painel', component: Painel },
      { path: 'transacoes', component: Transacoes },
      { path: 'alertas', component: Alertas },
      { path: 'perfil', component: Perfil },
      { path: 'personalizar', component: Personalizar },
      { path: 'sobre', component: Sobre },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
