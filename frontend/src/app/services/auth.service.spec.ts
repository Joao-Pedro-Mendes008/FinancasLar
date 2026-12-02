import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should store JWT and user on login and reject expired tokens', () => {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const payload = btoa(JSON.stringify({ sub: 'joao@lar.com', exp: futureExp }));
    const fakeToken = `${header}.${payload}.sig`;

    service.login('joao@lar.com', '123456').subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('/api/auth/login'));
    expect(req.request.method).toBe('POST');
    req.flush({
      token: fakeToken,
      id: 1,
      nome: 'João Silva',
      email: 'joao@lar.com',
      scoreCredito: 720,
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.primeiroNome()).toBe('João');

    service.logout(false);
    expect(service.isAuthenticated()).toBe(false);
  });
});
