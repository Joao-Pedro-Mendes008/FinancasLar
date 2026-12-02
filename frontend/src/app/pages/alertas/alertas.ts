import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AlertaService } from '../../services/alerta.service';
import { MercadoService } from '../../services/mercado.service';
import { AlertaMercado, CotacaoAtivo, IntencaoAlerta } from '../../services/types/api.types';

interface PontoGrafico {
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  data: string;
  preco: number;
}

const SVG_W = 1000;
const SVG_H = 200;
const PAD_TOP = 16;
const PAD_BOTTOM = 16;

@Component({
  selector: 'app-alertas',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './alertas.html',
  styleUrl: './alertas.scss',
})
export class Alertas implements OnInit {
  alertas = signal<AlertaMercado[]>([]);
  cotacoes = signal<Record<string, CotacaoAtivo>>({});
  carregando = signal(true);
  salvando = signal(false);
  atualizandoCotacoes = signal(false);
  apenasAtivos = signal(true);
  tickerGrafico = signal<string>('PETR4');
  pontoHoverIndex = signal<number | null>(null);

  readonly tickersPopulares = ['PETR4', 'VALE3', 'ITUB4', 'MGLU3'];

  form: FormGroup;

  readonly listaAcoesGrafico = computed(() => {
    const mapa = this.cotacoes();
    const chaves = Array.from(
      new Set([...this.tickersPopulares, ...this.alertas().map((a) => a.ticker)]),
    );
    return chaves.map((tk) => mapa[tk]).filter((c): c is CotacaoAtivo => Boolean(c));
  });

  readonly serieGraficoDetalhado = computed(() => {
    const cot = this.cotacoes()[this.tickerGrafico()];
    if (!cot || !cot.disponivel) {
      return null;
    }

    const alertaAtivo = this.alertas().find((a) => a.ticker === cot.ticker && a.ativo);
    const alvoPreco = alertaAtivo ? Number(alertaAtivo.precoAlvo) : null;
    const hist = cot.historico ?? [];

    if (hist.length === 0) {
      return {
        cotacao: cot,
        pontos: [] as PontoGrafico[],
        linePath: '',
        areaPath: '',
        ticksY: [] as { y: number; yPct: number; valor: number }[],
        ticksX: [] as { data: string }[],
        min: 0,
        max: 0,
        media: 0,
        variacaoPeriodo: cot.variacaoPercentual ?? 0,
        positivo: (cot.variacaoPercentual ?? 0) >= 0,
        alvoY: null as number | null,
        alvoPct: null as number | null,
        alvoPreco,
      };
    }

    const precos = hist.map((p) => Number(p.preco));
    const min = Math.min(...precos);
    const max = Math.max(...precos);
    const media = precos.reduce((s, v) => s + v, 0) / precos.length;

    const plotH = SVG_H - PAD_TOP - PAD_BOTTOM;
    const span = max - min || Math.max(max * 0.04, 0.5);
    const minY = min - span * 0.08;
    const maxY = max + span * 0.08;
    const rangeY = maxY - minY;

    const mapY = (valor: number): number =>
      Number((PAD_TOP + plotH - ((valor - minY) / rangeY) * plotH).toFixed(1));

    const pontos: PontoGrafico[] = hist.map((p, i) => {
      const x = hist.length === 1 ? SVG_W / 2 : (i / (hist.length - 1)) * SVG_W;
      const preco = Number(p.preco);
      const y = mapY(preco);
      return {
        x: Number(x.toFixed(1)),
        y,
        xPct: Number(((x / SVG_W) * 100).toFixed(2)),
        yPct: Number(((y / SVG_H) * 100).toFixed(2)),
        data: p.data,
        preco,
      };
    });

    const linePath = pontos
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ');
    const baseY = PAD_TOP + plotH;
    const areaPath = `${linePath} L ${pontos[pontos.length - 1].x} ${baseY} L ${pontos[0].x} ${baseY} Z`;

    const ticksY = [max, (min + max) / 2, min].map((valor) => {
      const y = mapY(valor);
      return {
        y,
        yPct: Number(((y / SVG_H) * 100).toFixed(2)),
        valor,
      };
    });

    const indicesX = Array.from(
      new Set([
        0,
        Math.floor((pontos.length - 1) / 3),
        Math.floor(((pontos.length - 1) * 2) / 3),
        pontos.length - 1,
      ]),
    ).sort((a, b) => a - b);

    const ticksX = indicesX.map((idx) => ({
      data: pontos[idx].data,
    }));

    let alvoY: number | null = null;
    let alvoPct: number | null = null;
    if (alvoPreco !== null) {
      const yCalculado = mapY(alvoPreco);
      if (yCalculado >= PAD_TOP && yCalculado <= baseY) {
        alvoY = yCalculado;
        alvoPct = Number(((yCalculado / SVG_H) * 100).toFixed(2));
      }
    }

    const primeiro = precos[0];
    const ultimo = precos[precos.length - 1];
    const variacaoPeriodo = primeiro > 0 ? ((ultimo - primeiro) / primeiro) * 100 : 0;

    return {
      cotacao: cot,
      pontos,
      linePath,
      areaPath,
      ticksY,
      ticksX,
      min,
      max,
      media,
      variacaoPeriodo,
      positivo: ultimo >= primeiro,
      alvoY,
      alvoPct,
      alvoPreco,
    };
  });

  readonly pontoHover = computed(() => {
    const idx = this.pontoHoverIndex();
    const serie = this.serieGraficoDetalhado();
    if (idx === null || !serie || idx < 0 || idx >= serie.pontos.length) {
      return null;
    }
    const ponto = serie.pontos[idx];
    const base = serie.pontos[0].preco;
    const variacaoDesdeInicio = base > 0 ? ((ponto.preco - base) / base) * 100 : 0;
    const leftPct = ponto.xPct;
    const topPct = ponto.yPct;
    const alinhamento = leftPct < 22 ? 'left' : leftPct > 78 ? 'right' : 'center';
    return {
      ...ponto,
      variacaoDesdeInicio,
      leftPct,
      topPct,
      alinhamento,
      abaixo: topPct < 35,
    };
  });

  constructor(
    private alertaService: AlertaService,
    private mercadoService: MercadoService,
    private toastr: ToastrService,
  ) {
    this.form = new FormGroup({
      ticker: new FormControl('', [
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9]{4,6}$/),
      ]),
      precoAlvo: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
      intencao: new FormControl<IntencaoAlerta>('Compra', [Validators.required]),
    });
  }

  ngOnInit(): void {
    this.carregarAlertas();
  }

  selecionarTicker(ticker: string): void {
    this.form.patchValue({ ticker });
    this.selecionarTickerGrafico(ticker);
  }

  selecionarTickerGrafico(ticker: string): void {
    this.tickerGrafico.set(ticker);
    this.pontoHoverIndex.set(null);
  }

  onGraficoMouseMove(event: MouseEvent): void {
    this.atualizarHoverPorPosicao(event.currentTarget as SVGSVGElement, event.clientX);
  }

  onGraficoTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    this.atualizarHoverPorPosicao(event.currentTarget as SVGSVGElement, touch.clientX);
  }

  private atualizarHoverPorPosicao(svgEl: SVGSVGElement, clientX: number): void {
    const serie = this.serieGraficoDetalhado();
    if (!serie || serie.pontos.length === 0) {
      return;
    }
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (serie.pontos.length - 1));
    if (this.pontoHoverIndex() !== idx) {
      this.pontoHoverIndex.set(idx);
    }
  }

  onGraficoMouseLeave(): void {
    if (this.pontoHoverIndex() !== null) {
      this.pontoHoverIndex.set(null);
    }
  }

  alternarFiltro(somenteAtivos: boolean): void {
    this.apenasAtivos.set(somenteAtivos);
    this.carregarAlertas();
  }

  carregarAlertas(): void {
    this.carregando.set(true);
    this.alertaService.listar(this.apenasAtivos()).subscribe({
      next: (lista) => {
        this.alertas.set(lista);
        this.carregando.set(false);
        this.buscarCotacoes(lista);
      },
      error: (err) => {
        this.carregando.set(false);
        this.toastr.error(err?.error?.message || 'Erro ao carregar alertas.');
      },
    });
  }

  buscarCotacoes(lista = this.alertas()): void {
    const tickers = Array.from(new Set([...this.tickersPopulares, ...lista.map((a) => a.ticker)]));
    this.atualizandoCotacoes.set(true);
    this.mercadoService
      .cotacoes(tickers)
      .pipe(catchError(() => of([])))
      .subscribe((res) => {
        const mapa: Record<string, CotacaoAtivo> = {};
        for (const item of res) {
          mapa[item.ticker] = item;
        }
        this.cotacoes.set(mapa);
        this.atualizandoCotacoes.set(false);

        const atual = this.tickerGrafico();
        if (!mapa[atual]?.disponivel) {
          const primeiro =
            res.find((c) => c.disponivel && (c.historico?.length ?? 0) > 0) ??
            res.find((c) => c.disponivel);
          if (primeiro) {
            this.tickerGrafico.set(primeiro.ticker);
          }
        }
      });
  }

  criarAlerta(): void {
    if (this.form.invalid || this.salvando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvando.set(true);
    const { ticker, precoAlvo, intencao } = this.form.value;
    const tickerNormalizado = String(ticker).trim().toUpperCase();

    this.alertaService
      .criar({
        ticker: tickerNormalizado,
        precoAlvo: Number(precoAlvo),
        intencao,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.toastr.success('Alerta criado com sucesso!');
          this.tickerGrafico.set(tickerNormalizado);
          this.form.patchValue({ ticker: '', precoAlvo: null });
          this.carregarAlertas();
        },
        error: (err) => {
          this.salvando.set(false);
          this.toastr.error(err?.error?.message || 'Não foi possível criar o alerta.');
        },
      });
  }

  alternarStatus(alerta: AlertaMercado): void {
    const novoStatus = !alerta.ativo;
    this.alertaService.alterarStatus(alerta.id, novoStatus).subscribe({
      next: () => {
        this.toastr.success(novoStatus ? 'Alerta reativado.' : 'Alerta pausado.');
        this.carregarAlertas();
      },
      error: (err) => {
        this.toastr.error(err?.error?.message || 'Erro ao atualizar status do alerta.');
      },
    });
  }

  excluir(id: number): void {
    this.alertaService.deletar(id).subscribe({
      next: () => {
        this.alertas.update((lista) => lista.filter((a) => a.id !== id));
        this.toastr.success('Alerta excluído.');
      },
      error: (err) => {
        this.toastr.error(err?.error?.message || 'Erro ao excluir alerta.');
      },
    });
  }

  alertaAtingido(alerta: AlertaMercado): boolean {
    if (!alerta.ativo) {
      return false;
    }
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
