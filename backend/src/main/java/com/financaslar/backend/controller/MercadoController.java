package com.financaslar.backend.controller;

import com.financaslar.backend.service.MercadoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/mercado")
@RequiredArgsConstructor
public class MercadoController {

    private final MercadoService mercadoService;

    @GetMapping("/resumo")
    public ResponseEntity<MercadoService.ResumoMercadoResponse> resumo() {
        return ResponseEntity.ok(mercadoService.obterResumoMacro());
    }

    @GetMapping("/cotacoes")
    public ResponseEntity<List<MercadoService.CotacaoAtivo>> cotacoes(
            @RequestParam(defaultValue = "") String tickers
    ) {
        List<String> lista = Arrays.stream(tickers.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        return ResponseEntity.ok(mercadoService.buscarCotacoes(lista));
    }
}
