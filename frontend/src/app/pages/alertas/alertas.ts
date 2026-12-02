import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AlertaService } from '../../services/alerta.service';
import { MercadoService } from '../../services/mercado.service';
import { AlertaMercado, CotacaoAtivo, IntencaoAlerta } from '../../services/types/api.types';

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

  readonly tickersPopulares = ['PETR4', 'VALE3', 'ITUB4', 'MGLU3'];

  form: FormGroup;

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
    if (lista.length === 0) {
      this.cotacoes.set({});
      return;
    }
    this.atualizandoCotacoes.set(true);
    const tickers = lista.map((a) => a.ticker);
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
      });
  }

  criarAlerta(): void {
    if (this.form.invalid || this.salvando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvando.set(true);
    const { ticker, precoAlvo, intencao } = this.form.value;

    this.alertaService
      .criar({
        ticker: String(ticker).trim().toUpperCase(),
        precoAlvo: Number(precoAlvo),
        intencao,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.toastr.success('Alerta criado com sucesso!');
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
