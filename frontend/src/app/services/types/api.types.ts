export type EstiloVisualApi = 'padrao' | 'mojangles' | 'frutiger-aero';

export interface LoginResponse {
  token: string;
  id: number;
  nome: string;
  email: string;
  scoreCredito: number;
  temaVisual?: EstiloVisualApi;
  modoEscuro?: boolean;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  scoreCredito: number;
  criadoEm?: string;
  temaVisual?: EstiloVisualApi;
  modoEscuro?: boolean;
}

export type TipoTransacao = 'Receita' | 'Despesa';

export interface Transacao {
  id: number;
  descricao: string;
  valor: number;
  dataOcorrencia: string;
  tipo: TipoTransacao;
  categoria: string;
}

export interface CriarTransacaoPayload {
  descricao: string;
  valor: number;
  dataOcorrencia: string;
  tipo: TipoTransacao;
  categoria: string;
}

export type IntencaoAlerta = 'Compra' | 'Venda';

export interface AlertaMercado {
  id: number;
  ticker: string;
  precoAlvo: number;
  intencao: IntencaoAlerta;
  ativo: boolean;
}

export interface CriarAlertaPayload {
  ticker: string;
  precoAlvo: number;
  intencao: IntencaoAlerta;
}

export interface CambioItem {
  codigo: string;
  nome: string;
  valor: number;
  variacaoPercentual: number | null;
  atualizadoEm: string;
}

export interface TaxaItem {
  nome: string;
  valor: number;
}

export interface ResumoMercado {
  moedas: CambioItem[];
  taxas: TaxaItem[];
  disponivel: boolean;
}

export interface PontoHistorico {
  data: string;
  preco: number;
}

export interface CotacaoAtivo {
  ticker: string;
  nome: string;
  precoAtual: number | null;
  variacaoPercentual: number | null;
  moeda: string;
  atualizadoEm: string;
  disponivel: boolean;
  observacao: string | null;
  historico?: PontoHistorico[];
}
