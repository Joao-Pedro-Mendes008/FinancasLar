import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AlertaService } from '../../services/alerta.service';
import { AuthService } from '../../services/auth.service';
import { MercadoService } from '../../services/mercado.service';
import { TransacaoService } from '../../services/transacao.service';
import {
  AlertaMercado,
  CotacaoAtivo,
  ResumoMercado,
  Transacao,
} from '../../services/types/api.types';

@Component({
  selector: 'app-painel',
  imports: [CommonModule, RouterLink],
  templateUrl: './painel.html',
  styleUrl: './painel.scss',
})
export class Painel implements OnInit {
  carregando = signal(true);
  carregandoMercado = signal(false);
  transacoes = signal<Transacao[]>([]);
  alertas = signal<AlertaMercado[]>([]);
  resumoMercado = signal<ResumoMercado | null>(null);
  cotacoes = signal<Record<string, CotacaoAtivo>>({});

  readonly totalReceitas = computed(() =>
    this.transacoes()
      .filter((t) => t.tipo === 'Receita')
      .reduce((acc, t) => acc + Number(t.valor), 0),
  );

  readonly totalDespesas = computed(() =>
    this.transacoes()
      .filter((t) => t.tipo === 'Despesa')
      .reduce((acc, t) => acc + Number(t.valor), 0),
  );

  readonly saldoAtual = computed(() => this.totalReceitas() - this.totalDespesas());

  readonly percentualReceitas = computed(() => {
    const soma = this.totalReceitas() + this.totalDespesas();
    return soma > 0 ? Math.round((this.totalReceitas() / soma) * 100) : 50;
  });

  readonly ultimasTransacoes = computed(() => this.transacoes().slice(0, 5));

  readonly principaisCategoriasDespesa = computed(() => {
    const mapa = new Map<string, number>();
    for (const t of this.transacoes()) {
      if (t.tipo === 'Despesa') {
        mapa.set(t.categoria, (mapa.get(t.categoria) ?? 0) + Number(t.valor));
      }
    }
    const total = this.totalDespesas() || 1;
    return Array.from(mapa.entries())
      .map(([categoria, valor]) => ({
        categoria,
        valor,
        percentual: Math.round((valor / total) * 100),
      }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 4);
  });

  readonly classificacaoScore = computed(() => {
    const score = this.authService.usuario()?.scoreCredito ?? 0;
    if (score >= 801) return 'Excelente';
    if (score >= 601) return 'Bom';
    if (score >= 301) return 'Regular';
    return 'Baixo';
  });

  constructor(
    public authService: AuthService,
    private transacaoService: TransacaoService,
    private alertaService: AlertaService,
    private mercadoService: MercadoService,
  ) {}

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.carregando.set(true);
    forkJoin({
      transacoes: this.transacaoService.listar().pipe(catchError(() => of([]))),
      alertas: this.alertaService.listar(true).pipe(catchError(() => of([]))),
      mercado: this.mercadoService.resumoMacro().pipe(catchError(() => of(null))),
    }).subscribe(({ transacoes, alertas, mercado }) => {
      this.transacoes.set(transacoes);
      this.alertas.set(alertas);
      this.resumoMercado.set(mercado);
      this.carregando.set(false);

      if (alertas.length > 0) {
        const tickers = alertas.map((a) => a.ticker);
        this.mercadoService
          .cotacoes(tickers)
          .pipe(catchError(() => of([])))
          .subscribe((lista) => {
            const mapa: Record<string, CotacaoAtivo> = {};
            for (const c of lista) {
              mapa[c.ticker] = c;
            }
            this.cotacoes.set(mapa);
          });
      }
    });
  }

  atualizarMercado(): void {
    this.carregandoMercado.set(true);
    this.mercadoService
      .resumoMacro()
      .pipe(catchError(() => of(null)))
      .subscribe((resumo) => {
        this.resumoMercado.set(resumo);
        this.carregandoMercado.set(false);
      });
  }

  alertaAtingido(alerta: AlertaMercado): boolean {
    const cotacao = this.cotacoes()[alerta.ticker];
    if (!cotacao || !cotacao.disponivel || cotacao.precoAtual === null) {
      return false;
    }
    if (alerta.intencao === 'Compra') {
      return Number(cotacao.precoAtual) <= Number(alerta.precoAlvo);
    }
    return Number(cotacao.precoAtual) >= Number(alerta.precoAlvo);
  }
}
