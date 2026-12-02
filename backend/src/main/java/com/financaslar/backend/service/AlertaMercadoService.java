package com.financaslar.backend.service;

import com.financaslar.backend.model.AlertaMercado;
import com.financaslar.backend.model.IntencaoAlerta;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.AlertaMercadoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AlertaMercadoService {

    private final AlertaMercadoRepository alertaMercadoRepository;
    private final UsuarioService usuarioService;

    @Transactional
    public AlertaMercado criar(Integer usuarioId, String ticker, BigDecimal precoAlvo, IntencaoAlerta intencao) {
        String tickerFormatado = ticker == null ? "" : ticker.trim().toUpperCase();
        if (tickerFormatado.length() < 4 || tickerFormatado.length() > 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O ticker deve ter entre 4 e 6 caracteres.");
        }

        if (precoAlvo == null || precoAlvo.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O preço alvo deve ser maior que zero.");
        }

        Usuario usuario = usuarioService.buscarPorId(usuarioId);

        AlertaMercado alerta = AlertaMercado.builder()
                .usuario(usuario)
                .ticker(tickerFormatado)
                .precoAlvo(precoAlvo)
                .intencao(intencao)
                .ativo(true)
                .build();

        return alertaMercadoRepository.save(alerta);
    }

    @Transactional(readOnly = true)
    public List<AlertaMercado> listarAtivosPorUsuario(Integer usuarioId) {
        return alertaMercadoRepository.findByUsuarioIdAndAtivoTrue(usuarioId);
    }

    @Transactional
    public AlertaMercado alterarStatus(Integer alertaId, Integer usuarioId, boolean ativo) {
        AlertaMercado alerta = alertaMercadoRepository.findById(alertaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alerta não encontrado."));

        if (!alerta.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este alerta.");
        }

        alerta.setAtivo(ativo);
        return alertaMercadoRepository.save(alerta);
    }

    @Transactional
    public void deletar(Integer alertaId, Integer usuarioId) {
        AlertaMercado alerta = alertaMercadoRepository.findById(alertaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alerta não encontrado."));

        if (!alerta.getUsuario().getId().equals(usuarioId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este alerta.");
        }

        alertaMercadoRepository.delete(alerta);
    }
}