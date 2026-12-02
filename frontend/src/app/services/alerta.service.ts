import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../core/api-config';
import { AlertaMercado, CriarAlertaPayload } from './types/api.types';

@Injectable({
  providedIn: 'root',
})
export class AlertaService {
  private readonly baseUrl = `${getApiBaseUrl()}/api/alertas`;

  constructor(private http: HttpClient) {}

  listar(apenasAtivos = true): Observable<AlertaMercado[]> {
    const params = new HttpParams().set('apenasAtivos', String(apenasAtivos));
    return this.http.get<AlertaMercado[]>(this.baseUrl, { params });
  }

  criar(payload: CriarAlertaPayload): Observable<AlertaMercado> {
    return this.http.post<AlertaMercado>(this.baseUrl, payload);
  }

  alterarStatus(id: number, ativo: boolean): Observable<AlertaMercado> {
    return this.http.patch<AlertaMercado>(`${this.baseUrl}/${id}/status`, { ativo });
  }

  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
