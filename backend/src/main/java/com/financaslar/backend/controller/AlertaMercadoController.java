package com.financaslar.backend.controller;

import com.financaslar.backend.model.AlertaMercado;
import com.financaslar.backend.model.IntencaoAlerta;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.service.AlertaMercadoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/alertas")
@RequiredArgsConstructor
public class AlertaMercadoController {

    private final AlertaMercadoService alertaMercadoService;

    public record CriarAlertaRequest(String ticker, BigDecimal precoAlvo, IntencaoAlerta intencao) {}
    public record AlterarStatusRequest(boolean ativo) {}
    public record AlertaResponse(
            Integer id,
            String ticker,
            BigDecimal precoAlvo,
            IntencaoAlerta intencao,
            Boolean ativo
    ) {
        public static AlertaResponse fromEntity(AlertaMercado alerta) {
            return new AlertaResponse(
                    alerta.getId(),
                    alerta.getTicker(),
                    alerta.getPrecoAlvo(),
                    alerta.getIntencao(),
                    alerta.getAtivo()
            );
        }
    }

    @PostMapping
    public ResponseEntity<AlertaResponse> criar(@AuthenticationPrincipal Usuario usuarioLogado,
                                                @RequestBody CriarAlertaRequest request) {
        AlertaMercado criado = alertaMercadoService.criar(
                usuarioLogado.getId(),
                request.ticker(),
                request.precoAlvo(),
                request.intencao()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(AlertaResponse.fromEntity(criado));
    }

    @GetMapping
    public ResponseEntity<List<AlertaResponse>> listar(
            @AuthenticationPrincipal Usuario usuarioLogado,
            @RequestParam(defaultValue = "true") boolean apenasAtivos
    ) {
        List<AlertaResponse> response = alertaMercadoService
                .listarPorUsuario(usuarioLogado.getId(), apenasAtivos)
                .stream()
                .map(AlertaResponse::fromEntity)
                .toList();

        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<AlertaResponse> alterarStatus(@AuthenticationPrincipal Usuario usuarioLogado,
                                                        @PathVariable Integer id,
                                                        @RequestBody AlterarStatusRequest request) {
        AlertaMercado atualizado = alertaMercadoService.alterarStatus(id, usuarioLogado.getId(), request.ativo());
        return ResponseEntity.ok(AlertaResponse.fromEntity(atualizado));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@AuthenticationPrincipal Usuario usuarioLogado,
                                        @PathVariable Integer id) {
        alertaMercadoService.deletar(id, usuarioLogado.getId());
        return ResponseEntity.noContent().build();
    }
}