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

interface SvgSeries {
  linePath: string;
  areaPath: string;
  min: number;
  max: number;
  lastX: number;
  lastY: number;
}

const TICKERS_PADRAO = ['PETR4', 'VALE3', 'ITUB4', 'MGLU3'];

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
  tickerSelecionado = signal<string>('PETR4');
  abaAtividade = signal<'transacoes' | 'alertas'>('transacoes');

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

  readonly ultimasTransacoes = computed(() => this.transacoes().slice(0, 6));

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
      .slice(0, 3);
  });

  readonly classificacaoScore = computed(() => {
    const score = this.authService.usuario()?.scoreCredito ?? 0;
    if (score >= 801) return 'Excelente';
    if (score >= 601) return 'Bom';
    if (score >= 301) return 'Regular';
    return 'Baixo';
  });

  readonly gaugeScore = computed(() => {
    const score = Math.max(0, Math.min(1000, this.authService.usuario()?.scoreCredito ?? 0));
    const arcoTotal = Math.PI * 58; // r = 58
    const offset = arcoTotal * (1 - score / 1000);
    return { score, arcoTotal, offset };
  });

  readonly serieEconomias = computed(() => {
    const ordenadas = [...this.transacoes()].sort((a, b) => {
      const cmp = a.dataOcorrencia.localeCompare(b.dataOcorrencia);
      return cmp !== 0 ? cmp : a.id - b.id;
    });
    if (ordenadas.length === 0) {
      return null;
    }

    let acumulado = 0;
    const pontos = ordenadas.map((t) => {
      acumulado += t.tipo === 'Receita' ? Number(t.valor) : -Number(t.valor);
      return acumulado;
    });

    const svg = this.gerarPathGrafico(pontos, 340, 96, 6, 8);
    return {
      ...svg,
      atual: acumulado,
      dataInicio: ordenadas[0].dataOcorrencia,
      dataFim: ordenadas[ordenadas.length - 1].dataOcorrencia,
      total: ordenadas.length,
    };
  });

  readonly listaAcoes = computed(() => {
    const mapa = this.cotacoes();
    const chaves = Array.from(
      new Set([...TICKERS_PADRAO, ...this.alertas().map((a) => a.ticker)]),
    );
    return chaves.map((ticker) => mapa[ticker]).filter((c): c is CotacaoAtivo => Boolean(c));
  });

  readonly serieAcaoSelecionada = computed(() => {
    const cot = this.cotacoes()[this.tickerSelecionado()];
    if (!cot || !cot.disponivel) {
      return null;
    }
    const hist = cot.historico ?? [];
    if (hist.length === 0) {
      return {
        cotacao: cot,
        svg: null,
        dataInicio: '',
        dataFim: '',
        positivo: (cot.variacaoPercentual ?? 0) >= 0,
      };
    }
    const precos = hist.map((p) => Number(p.preco));
    const svg = this.gerarPathGrafico(precos, 540, 108, 6, 10);
    const positivo = precos[precos.length - 1] >= precos[0];
    return {
      cotacao: cot,
      svg,
      dataInicio: hist[0].data,
      dataFim: hist[hist.length - 1].data,
      positivo,
    };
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
      this.carregarCotacoesAcoes(alertas);
    });
  }

  carregarCotacoesAcoes(alertas = this.alertas()): void {
    const tickers = Array.from(new Set([...TICKERS_PADRAO, ...alertas.map((a) => a.ticker)]));
    this.mercadoService
      .cotacoes(tickers)
      .pipe(catchError(() => of([])))
      .subscribe((lista) => {
        const mapa: Record<string, CotacaoAtivo> = {};
        for (const c of lista) {
          mapa[c.ticker] = c;
        }
        this.cotacoes.set(mapa);

        const atual = this.tickerSelecionado();
        if (!mapa[atual]?.disponivel) {
          const primeiro = lista.find((c) => c.disponivel && (c.historico?.length ?? 0) > 0)
            ?? lista.find((c) => c.disponivel);
          if (primeiro) {
            this.tickerSelecionado.set(primeiro.ticker);
          }
        }
      });
  }

  selecionarTicker(ticker: string): void {
    this.tickerSelecionado.set(ticker);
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
    this.carregarCotacoesAcoes();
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

  private gerarPathGrafico(
    valoresBrutos: number[],
    w: number,
    h: number,
    padX = 6,
    padY = 8,
  ): SvgSeries {
    const valores = valoresBrutos.length === 1 ? [valoresBrutos[0], valoresBrutos[0]] : valoresBrutos;
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const range = max - min;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;

    const coords = valores.map((v, idx) => {
      const x = padX + (idx / (valores.length - 1)) * usableW;
      const y = range === 0 ? h / 2 : padY + (1 - (v - min) / range) * usableH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const linePath = coords
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');
    const first = coords[0];
    const last = coords[coords.length - 1];
    const base = h - 2;
    const areaPath = `${linePath} L ${last.x} ${base} L ${first.x} ${base} Z`;

    return {
      linePath,
      areaPath,
      min,
      max,
      lastX: last.x,
      lastY: last.y,
    };
  }
}
