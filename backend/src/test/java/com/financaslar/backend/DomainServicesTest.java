package com.financaslar.backend;

import com.financaslar.backend.model.AlertaMercado;
import com.financaslar.backend.model.IntencaoAlerta;
import com.financaslar.backend.model.TipoTransacao;
import com.financaslar.backend.model.Transacao;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.AlertaMercadoRepository;
import com.financaslar.backend.repository.TransacaoRepository;
import com.financaslar.backend.repository.UsuarioRepository;
import com.financaslar.backend.service.AlertaMercadoService;
import com.financaslar.backend.service.TransacaoService;
import com.financaslar.backend.service.UsuarioService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DomainServicesTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private TransacaoRepository transacaoRepository;
    @Mock
    private AlertaMercadoRepository alertaRepository;
    @Mock
    private UsuarioService usuarioLookupMock;

    private UsuarioService usuarioService;
    private TransacaoService transacaoService;
    private AlertaMercadoService alertaMercadoService;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(usuarioRepository, passwordEncoder);
        transacaoService = new TransacaoService(transacaoRepository, usuarioLookupMock);
        alertaMercadoService = new AlertaMercadoService(alertaRepository, usuarioLookupMock);
    }

    @Test
    void deveNormalizarEmailAntesDeVerificarDuplicidade() {
        when(usuarioRepository.existsByEmail("teste@lar.com")).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> usuarioService.registrar("João", "  Teste@Lar.com ", "123456"));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void deveImpedirExclusaoDeTransacaoDeOutroUsuario() {
        Usuario dono = Usuario.builder().id(10).build();
        Transacao tx = Transacao.builder()
                .id(1)
                .usuario(dono)
                .descricao("Mercado")
                .valor(new BigDecimal("100.00"))
                .dataOcorrencia(LocalDate.now())
                .tipo(TipoTransacao.Despesa)
                .categoria("Alimentação")
                .build();

        when(transacaoRepository.findById(1)).thenReturn(Optional.of(tx));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> transacaoService.deletar(1, 99));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(transacaoRepository, never()).delete(any());
    }

    @Test
    void deveValidarTickerAoCriarAlerta() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> alertaMercadoService.criar(1, "AB!", new BigDecimal("25.00"), IntencaoAlerta.Compra));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void deveNormalizarTickerAoCriarAlertaValido() {
        Usuario usuario = Usuario.builder().id(1).build();
        when(usuarioLookupMock.buscarPorId(1)).thenReturn(usuario);
        when(alertaRepository.save(any(AlertaMercado.class))).thenAnswer(inv -> inv.getArgument(0));

        AlertaMercado salvo = alertaMercadoService.criar(1, " petr4 ", new BigDecimal("35.50"), IntencaoAlerta.Compra);

        assertEquals("PETR4", salvo.getTicker());
        assertTrue(salvo.getAtivo());
    }

    @Test
    void deveAtualizarPreferenciasDeTemaValidas() {
        Usuario usuario = Usuario.builder().id(1).temaVisual("padrao").modoEscuro(false).build();
        when(usuarioRepository.findById(1)).thenReturn(Optional.of(usuario));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

        Usuario atualizado = usuarioService.atualizarPreferenciasTema(1, " Frutiger-Aero ", true);

        assertEquals("frutiger-aero", atualizado.getTemaVisual());
        assertTrue(atualizado.getModoEscuro());
    }

    @Test
    void deveRejeitarTemaVisualInvalido() {
        Usuario usuario = Usuario.builder().id(1).temaVisual("padrao").modoEscuro(false).build();
        when(usuarioRepository.findById(1)).thenReturn(Optional.of(usuario));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> usuarioService.atualizarPreferenciasTema(1, "desconhecido", false));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void deveAtualizarTransacaoDoProprioUsuario() {
        Usuario dono = Usuario.builder().id(10).build();
        Transacao existente = Transacao.builder()
                .id(5)
                .usuario(dono)
                .descricao("Mercado")
                .valor(new BigDecimal("100.00"))
                .dataOcorrencia(LocalDate.of(2026, 11, 1))
                .tipo(TipoTransacao.Despesa)
                .categoria("Alimentação")
                .build();

        when(transacaoRepository.findById(5)).thenReturn(Optional.of(existente));
        when(transacaoRepository.save(any(Transacao.class))).thenAnswer(inv -> inv.getArgument(0));

        Transacao atualizada = transacaoService.atualizar(
                5,
                10,
                "  Feira semanal  ",
                new BigDecimal("145.50"),
                LocalDate.of(2026, 11, 2),
                TipoTransacao.Despesa,
                "  Alimentação  "
        );

        assertEquals("Feira semanal", atualizada.getDescricao());
        assertEquals(new BigDecimal("145.50"), atualizada.getValor());
        assertEquals(LocalDate.of(2026, 11, 2), atualizada.getDataOcorrencia());
    }

    @Test
    void deveImpedirAtualizacaoDeTransacaoDeOutroUsuario() {
        Usuario dono = Usuario.builder().id(10).build();
        Transacao existente = Transacao.builder()
                .id(5)
                .usuario(dono)
                .descricao("Mercado")
                .valor(new BigDecimal("100.00"))
                .dataOcorrencia(LocalDate.now())
                .tipo(TipoTransacao.Despesa)
                .categoria("Alimentação")
                .build();

        when(transacaoRepository.findById(5)).thenReturn(Optional.of(existente));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> transacaoService.atualizar(
                        5,
                        99,
                        "Alterada",
                        new BigDecimal("50.00"),
                        LocalDate.now(),
                        TipoTransacao.Despesa,
                        "Outros"
                ));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(transacaoRepository, never()).save(any());
    }
}
