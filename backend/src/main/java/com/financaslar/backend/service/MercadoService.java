package com.financaslar.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class MercadoService {

    private static final Pattern TICKER_PATTERN = Pattern.compile("^[A-Z0-9]{4,6}$");

    private final RestClient restClient;
    private final String brapiToken;

    public MercadoService(@Value("${mercado.brapi-token:}") String brapiToken) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout((int) Duration.ofSeconds(3).toMillis());
        factory.setReadTimeout((int) Duration.ofSeconds(5).toMillis());
        this.restClient = RestClient.builder().requestFactory(factory).build();
        this.brapiToken = brapiToken == null ? "" : brapiToken.trim();
    }

    public record CambioItem(String codigo, String nome, BigDecimal valor, BigDecimal variacaoPercentual, String atualizadoEm) {}
    public record TaxaItem(String nome, BigDecimal valor) {}
    public record ResumoMercadoResponse(List<CambioItem> moedas, List<TaxaItem> taxas, boolean disponivel) {}
    public record PontoHistorico(String data, BigDecimal preco) {}
    public record CotacaoAtivo(
            String ticker,
            String nome,
            BigDecimal precoAtual,
            BigDecimal variacaoPercentual,
            String moeda,
            String atualizadoEm,
            boolean disponivel,
            String observacao,
            List<PontoHistorico> historico
    ) {}

    public ResumoMercadoResponse obterResumoMacro() {
        List<CambioItem> moedas = buscarMoedas();
        List<TaxaItem> taxas = buscarTaxas();
        boolean disponivel = !moedas.isEmpty() || !taxas.isEmpty();
        return new ResumoMercadoResponse(moedas, taxas, disponivel);
    }

    public List<CotacaoAtivo> buscarCotacoes(List<String> tickersBrutos) {
        if (tickersBrutos == null || tickersBrutos.isEmpty()) {
            return List.of();
        }
        if (tickersBrutos.size() > 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Máximo de 15 tickers por consulta.");
        }

        List<String> tickers = tickersBrutos.stream()
                .map(t -> t == null ? "" : t.trim().toUpperCase())
                .filter(t -> !t.isEmpty())
                .distinct()
                .toList();

        for (String t : tickers) {
            if (!TICKER_PATTERN.matcher(t).matches()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ticker inválido: " + t);
            }
        }

        Map<String, CotacaoAtivo> encontrados = new LinkedHashMap<>();
        for (String ticker : tickers) {
            CotacaoAtivo cotacao = buscarTickerIndividual(ticker);
            encontrados.put(ticker, cotacao);
        }

        return new ArrayList<>(encontrados.values());
    }

    private CotacaoAtivo buscarTickerIndividual(String ticker) {
        try {
            RestClient.RequestHeadersSpec<?> spec = restClient.get()
                    .uri("https://brapi.dev/api/quote/{ticker}?range=1mo&interval=1d", ticker);
            if (!brapiToken.isEmpty()) {
                spec = spec.header("Authorization", "Bearer " + brapiToken);
            }
            Map<String, Object> body = spec.retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (body != null && body.get("results") instanceof List<?> results && !results.isEmpty()
                    && results.get(0) instanceof Map<?, ?> item) {
                BigDecimal preco = toBigDecimal(item.get("regularMarketPrice"));
                BigDecimal variacao = toBigDecimal(item.get("regularMarketChangePercent"));
                String nome = item.get("shortName") != null ? item.get("shortName").toString() : ticker;
                String moeda = item.get("currency") != null ? item.get("currency").toString() : "BRL";
                String hora = item.get("regularMarketTime") != null ? item.get("regularMarketTime").toString() : "";
                List<PontoHistorico> historico = extrairHistorico(item.get("historicalDataPrice"));

                if (preco != null) {
                    return new CotacaoAtivo(ticker, nome, preco, variacao, moeda, hora, true, null, historico);
                }
            }
        } catch (Exception ignored) {
            // Free tier on brapi.dev supports select demo tickers (e.g., PETR4, VALE3, ITUB4, MGLU3) without token
        }

        return new CotacaoAtivo(
                ticker,
                ticker,
                null,
                null,
                "BRL",
                "",
                false,
                "Cotação ao vivo indisponível para este ticker no plano gratuito.",
                List.of()
        );
    }

    private List<PontoHistorico> extrairHistorico(Object raw) {
        if (!(raw instanceof List<?> lista)) {
            return List.of();
        }
        List<PontoHistorico> pontos = new ArrayList<>();
        for (Object entrada : lista) {
            if (!(entrada instanceof Map<?, ?> mapa)) {
                continue;
            }
            BigDecimal close = toBigDecimal(mapa.get("close"));
            Object dateObj = mapa.get("date");
            if (close == null || dateObj == null) {
                continue;
            }
            try {
                long epoch = Long.parseLong(dateObj.toString());
                String dataIso = Instant.ofEpochSecond(epoch).atZone(ZoneOffset.UTC).toLocalDate().toString();
                pontos.add(new PontoHistorico(dataIso, close));
            } catch (NumberFormatException ignored) {
                // Skip invalid timestamp entries
            }
        }
        pontos.sort(Comparator.comparing(PontoHistorico::data));
        return pontos;
    }

    private List<CambioItem> buscarMoedas() {
        List<CambioItem> lista = new ArrayList<>();
        try {
            Map<String, Object> body = restClient.get()
                    .uri("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (body == null) {
                return lista;
            }
            for (String chave : List.of("USDBRL", "EURBRL", "BTCBRL")) {
                if (body.get(chave) instanceof Map<?, ?> item) {
                    String codigo = item.get("code") != null ? item.get("code").toString() : chave;
                    String nome = item.get("name") != null ? item.get("name").toString() : codigo;
                    BigDecimal bid = toBigDecimal(item.get("bid"));
                    BigDecimal pct = toBigDecimal(item.get("pctChange"));
                    String createDate = item.get("create_date") != null ? item.get("create_date").toString() : "";
                    if (bid != null) {
                        lista.add(new CambioItem(codigo, nome, bid, pct, createDate));
                    }
                }
            }
        } catch (Exception ignored) {
            // External API timeout or offline environment handled gracefully
        }
        return lista;
    }

    private List<TaxaItem> buscarTaxas() {
        List<TaxaItem> lista = new ArrayList<>();
        try {
            List<Map<String, Object>> body = restClient.get()
                    .uri("https://brasilapi.com.br/api/taxas/v1")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (body == null) {
                return lista;
            }
            for (Map<String, Object> item : body) {
                String nome = item.get("nome") != null ? item.get("nome").toString() : null;
                BigDecimal valor = toBigDecimal(item.get("valor"));
                if (nome != null && valor != null) {
                    lista.add(new TaxaItem(nome, valor));
                }
            }
        } catch (Exception ignored) {
            // External API timeout or offline environment handled gracefully
        }
        return lista;
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return new BigDecimal(value.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
