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

    @Transactional
    public Transacao criar(Integer usuarioId, String descricao, BigDecimal valor,
                           LocalDate dataOcorrencia, TipoTransacao tipo, String categoria) {
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O valor da transação deve ser maior que zero.");
        }

        Usuario usuario = usuarioService.buscarPorId(usuarioId);

        Transacao transacao = Transacao.builder()
                .usuario(usuario)
                .descricao(descricao)
                .valor(valor)
                .dataOcorrencia(dataOcorrencia)
                .tipo(tipo)
                .categoria(categoria)
                .build();

        return transacaoRepository.save(transacao);
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarPorUsuario(Integer usuarioId) {
        return transacaoRepository.findByUsuarioIdOrderByDataOcorrenciaDesc(usuarioId);
    }

    @Transactional(readOnly = true)
    public List<Transacao> listarPorPeriodo(Integer usuarioId, LocalDate inicio, LocalDate fim) {
        return transacaoRepository.findByUsuarioIdAndDataOcorrenciaBetween(usuarioId, inicio, fim);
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