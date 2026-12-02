package com.financaslar.backend.controller;

import com.financaslar.backend.model.TipoTransacao;
import com.financaslar.backend.model.Transacao;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.service.TransacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transacoes")
@RequiredArgsConstructor
public class TransacaoController {

    private final TransacaoService transacaoService;

    public record CriarTransacaoRequest(
            String descricao,
            BigDecimal valor,
            LocalDate dataOcorrencia,
            TipoTransacao tipo,
            String categoria
    ) {}

    public record TransacaoResponse(
            Integer id,
            String descricao,
            BigDecimal valor,
            LocalDate dataOcorrencia,
            TipoTransacao tipo,
            String categoria
    ) {
        public static TransacaoResponse fromEntity(Transacao t) {
            return new TransacaoResponse(
                    t.getId(),
                    t.getDescricao(),
                    t.getValor(),
                    t.getDataOcorrencia(),
                    t.getTipo(),
                    t.getCategoria()
            );
        }
    }

    @PostMapping
    public ResponseEntity<TransacaoResponse> criar(@AuthenticationPrincipal Usuario usuarioLogado,
                                                   @RequestBody CriarTransacaoRequest request) {
        Transacao criada = transacaoService.criar(
                usuarioLogado.getId(),
                request.descricao(),
                request.valor(),
                request.dataOcorrencia(),
                request.tipo(),
                request.categoria()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(TransacaoResponse.fromEntity(criada));
    }

    @GetMapping
    public ResponseEntity<List<TransacaoResponse>> listar(
            @AuthenticationPrincipal Usuario usuarioLogado,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim
    ) {
        List<Transacao> lista;
        if (inicio != null || fim != null) {
            LocalDate dataInicio = inicio != null ? inicio : LocalDate.of(1900, 1, 1);
            LocalDate dataFim = fim != null ? fim : LocalDate.of(2999, 12, 31);
            lista = transacaoService.listarPorPeriodo(usuarioLogado.getId(), dataInicio, dataFim);
        } else {
            lista = transacaoService.listarPorUsuario(usuarioLogado.getId());
        }

        List<TransacaoResponse> response = lista.stream()
                .map(TransacaoResponse::fromEntity)
                .toList();

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransacaoResponse> atualizar(@AuthenticationPrincipal Usuario usuarioLogado,
                                                       @PathVariable Integer id,
                                                       @RequestBody CriarTransacaoRequest request) {
        Transacao atualizada = transacaoService.atualizar(
                id,
                usuarioLogado.getId(),
                request.descricao(),
                request.valor(),
                request.dataOcorrencia(),
                request.tipo(),
                request.categoria()
        );
        return ResponseEntity.ok(TransacaoResponse.fromEntity(atualizada));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@AuthenticationPrincipal Usuario usuarioLogado,
                                        @PathVariable Integer id) {
        transacaoService.deletar(id, usuarioLogado.getId());
        return ResponseEntity.noContent().build();
    }
}