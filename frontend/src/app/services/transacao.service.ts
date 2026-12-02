import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../core/api-config';
import { CriarTransacaoPayload, Transacao } from './types/api.types';

@Injectable({
  providedIn: 'root',
})
export class TransacaoService {
  private readonly baseUrl = `${getApiBaseUrl()}/api/transacoes`;

  constructor(private http: HttpClient) {}

  listar(inicio?: string, fim?: string): Observable<Transacao[]> {
    let params = new HttpParams();
    if (inicio) {
      params = params.set('inicio', inicio);
    }
    if (fim) {
      params = params.set('fim', fim);
    }
    return this.http.get<Transacao[]>(this.baseUrl, { params });
  }

  criar(payload: CriarTransacaoPayload): Observable<Transacao> {
    return this.http.post<Transacao>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: CriarTransacaoPayload): Observable<Transacao> {
    return this.http.put<Transacao>(`${this.baseUrl}/${id}`, payload);
  }

  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
