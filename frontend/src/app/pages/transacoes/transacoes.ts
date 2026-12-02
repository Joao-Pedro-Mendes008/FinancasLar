import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { TransacaoService } from '../../services/transacao.service';
import { TipoTransacao, Transacao } from '../../services/types/api.types';

@Component({
  selector: 'app-transacoes',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './transacoes.html',
  styleUrl: './transacoes.scss',
})
export class Transacoes implements OnInit {
  transacoes = signal<Transacao[]>([]);
  carregando = signal(true);
  salvando = signal(false);
  filtroTipo = signal<'Todas' | TipoTransacao>('Todas');
  busca = signal('');
  confirmandoId = signal<number | null>(null);
  editandoId = signal<number | null>(null);

  inicioFiltro = signal('');
  fimFiltro = signal('');

  readonly categoriasSugeridas = [
    'Salário',
    'Freelance',
    'Rendimentos',
    'Moradia',
    'Alimentação',
    'Contas da Casa',
    'Transporte',
    'Saúde',
    'Educação',
    'Lazer',
    'Investimentos',
    'Outros',
  ];

  form: FormGroup;

  readonly transacoesFiltradas = computed(() => {
    const tipo = this.filtroTipo();
    const termo = this.busca().trim().toLowerCase();
    return this.transacoes().filter((t) => {
      if (tipo !== 'Todas' && t.tipo !== tipo) {
        return false;
      }
      if (
        termo &&
        !t.descricao.toLowerCase().includes(termo) &&
        !t.categoria.toLowerCase().includes(termo)
      ) {
        return false;
      }
      return true;
    });
  });

  readonly totalReceitas = computed(() =>
    this.transacoesFiltradas()
      .filter((t) => t.tipo === 'Receita')
      .reduce((acc, t) => acc + Number(t.valor), 0),
  );

  readonly totalDespesas = computed(() =>
    this.transacoesFiltradas()
      .filter((t) => t.tipo === 'Despesa')
      .reduce((acc, t) => acc + Number(t.valor), 0),
  );

  readonly saldoPeriodo = computed(() => this.totalReceitas() - this.totalDespesas());

  constructor(
    private transacaoService: TransacaoService,
    private toastr: ToastrService,
  ) {
    const hoje = new Date().toISOString().slice(0, 10);
    this.form = new FormGroup({
      descricao: new FormControl('', [Validators.required, Validators.maxLength(150)]),
      valor: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
      dataOcorrencia: new FormControl(hoje, [Validators.required]),
      tipo: new FormControl<TipoTransacao>('Despesa', [Validators.required]),
      categoria: new FormControl('Alimentação', [Validators.required, Validators.maxLength(50)]),
      categoriaPersonalizada: new FormControl('', [Validators.maxLength(50)]),
    });

    this.form.get('categoria')?.valueChanges.subscribe((valor) => {
      const customCtrl = this.form.get('categoriaPersonalizada');
      if (valor === '__outra__') {
        customCtrl?.setValidators([Validators.required, Validators.maxLength(50)]);
      } else {
        customCtrl?.clearValidators();
        customCtrl?.setValue('', { emitEvent: false });
      }
      customCtrl?.updateValueAndValidity({ emitEvent: false });
    });
  }

  get usarCategoriaPersonalizada(): boolean {
    return this.form.get('categoria')?.value === '__outra__';
  }

  ngOnInit(): void {
    this.buscarTransacoes();
  }

  buscarTransacoes(): void {
    this.carregando.set(true);
    const inicio = this.inicioFiltro() || undefined;
    const fim = this.fimFiltro() || undefined;

    this.transacaoService.listar(inicio, fim).subscribe({
      next: (lista) => {
        this.transacoes.set(lista);
        this.carregando.set(false);
      },
      error: (err) => {
        this.carregando.set(false);
        this.toastr.error(err?.error?.message || 'Erro ao carregar transações.');
      },
    });
  }

  filtrarMesAtual(): void {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = agora.getMonth();
    const primeiroDia = new Date(ano, mes, 1).toISOString().slice(0, 10);
    const ultimoDia = new Date(ano, mes + 1, 0).toISOString().slice(0, 10);
    this.inicioFiltro.set(primeiroDia);
    this.fimFiltro.set(ultimoDia);
    this.buscarTransacoes();
  }

  limparPeriodo(): void {
    this.inicioFiltro.set('');
    this.fimFiltro.set('');
    this.buscarTransacoes();
  }

  iniciarEdicao(t: Transacao): void {
    this.confirmandoId.set(null);
    this.editandoId.set(t.id);
    const catPadrao = this.categoriasSugeridas.includes(t.categoria);
    this.form.patchValue({
      descricao: t.descricao,
      valor: Number(t.valor),
      dataOcorrencia: t.dataOcorrencia,
      tipo: t.tipo,
      categoria: catPadrao ? t.categoria : '__outra__',
    });
    if (!catPadrao) {
      this.form.patchValue({ categoriaPersonalizada: t.categoria }, { emitEvent: false });
      this.form.get('categoriaPersonalizada')?.updateValueAndValidity({ emitEvent: false });
    }
  }

  cancelarEdicao(): void {
    this.editandoId.set(null);
    this.form.reset({
      descricao: '',
      valor: null,
      dataOcorrencia: new Date().toISOString().slice(0, 10),
      tipo: 'Despesa',
      categoria: 'Alimentação',
      categoriaPersonalizada: '',
    });
  }

  salvarTransacao(): void {
    if (this.form.invalid || this.salvando()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.value;
    const categoriaFinal =
      raw.categoria === '__outra__'
        ? String(raw.categoriaPersonalizada ?? '').trim()
        : String(raw.categoria ?? '').trim();

    if (!categoriaFinal) {
      this.toastr.error('Informe o nome da categoria.');
      return;
    }

    const payload = {
      descricao: String(raw.descricao ?? '').trim(),
      valor: Number(raw.valor),
      dataOcorrencia: raw.dataOcorrencia,
      tipo: raw.tipo,
      categoria: categoriaFinal,
    };

    this.salvando.set(true);
    const idEdicao = this.editandoId();

    const operacao =
      idEdicao !== null
        ? this.transacaoService.atualizar(idEdicao, payload)
        : this.transacaoService.criar(payload);

    operacao.subscribe({
      next: () => {
        this.salvando.set(false);
        if (idEdicao !== null) {
          this.toastr.success('Transação atualizada!');
          this.cancelarEdicao();
        } else {
          this.toastr.success('Transação registrada!');
          this.form.patchValue({
            descricao: '',
            valor: null,
            categoriaPersonalizada: '',
          });
          if (raw.categoria === '__outra__') {
            this.form.patchValue({ categoria: 'Outros' });
          }
        }
        this.buscarTransacoes();
      },
      error: (err) => {
        this.salvando.set(false);
        this.toastr.error(err?.error?.message || 'Não foi possível salvar a transação.');
      },
    });
  }

  pedirConfirmacao(id: number): void {
    this.confirmandoId.set(id);
  }

  cancelarConfirmacao(): void {
    this.confirmandoId.set(null);
  }

  excluir(id: number): void {
    this.transacaoService.deletar(id).subscribe({
      next: () => {
        this.confirmandoId.set(null);
        if (this.editandoId() === id) {
          this.cancelarEdicao();
        }
        this.transacoes.update((lista) => lista.filter((t) => t.id !== id));
        this.toastr.success('Transação excluída.');
      },
      error: (err) => {
        this.toastr.error(err?.error?.message || 'Erro ao excluir transação.');
      },
    });
  }
}
