package com.financaslar.backend.service;

import com.financaslar.backend.model.TipoTransacao;
import com.financaslar.backend.model.Transacao;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.TransacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TransacaoService {

    private final TransacaoRepository transacaoRepository;
    private final UsuarioService usuarioService;

    private record CamposValidados(String descricao, String categoria) {}

    private CamposValidados validarCampos(String descricao, BigDecimal valor,
                                          LocalDate dataOcorrencia, TipoTransacao tipo, String categoria) {
        String descricaoLimpa = descricao == null ? "" : descricao.trim();
        String categoriaLimpa = categoria == null ? "" : categoria.trim();

        if (descricaoLimpa.isEmpty() || descricaoLimpa.length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A descrição é obrigatória e deve ter no máximo 150 caracteres.");
        }
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O valor da transação deve ser maior que zero.");
        }
        if (dataOcorrencia == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A data da transação é obrigatória.");
        }
        if (tipo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O tipo da transação (Receita ou Despesa) é obrigatório.");
        }
        if (categoriaLimpa.isEmpty() || categoriaLimpa.length() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A categoria é obrigatória e deve ter no máximo 50 caracteres.");
        }
        return new CamposValidados(descricaoLimpa, categoriaLimpa);
    }

    @Transactional
    public Transacao criar(Integer usuarioId, String descricao, BigDecimal valor,
                           LocalDate dataOcorrencia, TipoTransacao tipo, String categoria) {
        CamposValidados campos = validarCampos(descricao, valor, dataOcorrencia, tipo, categoria);

        Usuario usuario = usuarioService.buscarPorId(usuarioId);

        Transacao transacao = Transacao.builder()
                .usuario(usuario)
                .descricao(campos.descricao())
                .valor(valor)
                .dataOcorrencia(dataOcorrencia)
                .tipo(tipo)
                .categoria(campos.categoria())
                .build();

        return transacaoRepository.save(transacao);
    }

    @Transactional
    public Transacao atualizar(Integer transacaoId, Integer usuarioId, String descricao, BigDecimal valor,
                               LocalDate dataOcorrencia, TipoTransacao tipo, String categoria) {
        CamposValidados campos = validarCampos(descricao, valor, dataOcorrencia, tipo, categoria);

        Transacao transacao = transacaoRepository.findById(transacaoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transação não encontrada."));

        if (!transacao.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a esta transação.");
        }

        transacao.setDescricao(campos.descricao());
        transacao.setValor(valor);
        transacao.setDataOcorrencia(dataOcorrencia);
        transacao.setTipo(tipo);
        transacao.setCategoria(campos.categoria());

        return transacaoRepository.save(transacao);
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarPorUsuario(Integer usuarioId) {
        return transacaoRepository.findByUsuarioIdOrderByDataOcorrenciaDesc(usuarioId);
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarPorPeriodo(Integer usuarioId, LocalDate inicio, LocalDate fim) {
        if (inicio.isAfter(fim)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A data inicial não pode ser posterior à data final.");
        }
        return transacaoRepository.findByUsuarioIdAndDataOcorrenciaBetweenOrderByDataOcorrenciaDesc(
                usuarioId, inicio, fim);
    }

    @Transactional
    public void deletar(Integer transacaoId, Integer usuarioId) {
        Transacao transacao = transacaoRepository.findById(transacaoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transação não encontrada."));

        if (!transacao.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a esta transação.");
        }

        transacaoRepository.delete(transacao);
    }
}
