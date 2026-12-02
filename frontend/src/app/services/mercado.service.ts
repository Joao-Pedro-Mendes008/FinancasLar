import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { getApiBaseUrl } from '../core/api-config';
import { CotacaoAtivo, ResumoMercado } from './types/api.types';

@Injectable({
  providedIn: 'root',
})
export class MercadoService {
  private readonly baseUrl = `${getApiBaseUrl()}/api/mercado`;

  constructor(private http: HttpClient) {}

  resumoMacro(): Observable<ResumoMercado> {
    return this.http.get<ResumoMercado>(`${this.baseUrl}/resumo`);
  }

  cotacoes(tickers: string[]): Observable<CotacaoAtivo[]> {
    const limpos = Array.from(
      new Set(
        tickers
          .map((t) => t.trim().toUpperCase())
          .filter((t) => t.length >= 4 && t.length <= 6),
      ),
    );
    if (limpos.length === 0) {
      return of([]);
    }
    const params = new HttpParams().set('tickers', limpos.join(','));
    return this.http.get<CotacaoAtivo[]>(`${this.baseUrl}/cotacoes`, { params });
  }
}
