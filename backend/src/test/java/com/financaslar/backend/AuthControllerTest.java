package com.financaslar.backend;

import com.financaslar.backend.controller.AuthController;
import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.UsuarioRepository;
import com.financaslar.backend.service.JwtService;
import com.financaslar.backend.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private UsuarioService usuarioService;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthController authController;

    @Test
    void deveAutenticarUsuarioValido() {
        Usuario usuario = Usuario.builder()
                .id(1)
                .nome("Ana Paula")
                .email("ana@lar.com")
                .senhaHash("hash")
                .scoreCredito(750)
                .bloqueado(false)
                .temaVisual("mojangles")
                .modoEscuro(true)
                .build();

        when(usuarioRepository.findByEmail("ana@lar.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("123456", "hash")).thenReturn(true);
        when(jwtService.gerarToken(usuario)).thenReturn("jwt-token-123");

        ResponseEntity<AuthController.LoginResponse> resposta =
                authController.login(new AuthController.LoginRequest("  Ana@lar.com ", "123456"));

        assertEquals(HttpStatus.OK, resposta.getStatusCode());
        assertNotNull(resposta.getBody());
        assertEquals("jwt-token-123", resposta.getBody().token());
        assertEquals("Ana Paula", resposta.getBody().nome());
        assertEquals("mojangles", resposta.getBody().temaVisual());
        assertTrue(resposta.getBody().modoEscuro());
        verify(usuarioService).resetarTentativasLogin(usuario);
    }

    @Test
    void deveRegistrarFalhaQuandoSenhaIncorreta() {
        Usuario usuario = Usuario.builder()
                .id(1)
                .email("ana@lar.com")
                .senhaHash("hash")
                .bloqueado(false)
                .build();

        when(usuarioRepository.findByEmail("ana@lar.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("errada", "hash")).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> authController.login(new AuthController.LoginRequest("ana@lar.com", "errada")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        verify(usuarioService).registrarFalhaLogin("ana@lar.com");
    }

    @Test
    void deveRecusarUsuarioBloqueado() {
        Usuario usuario = Usuario.builder()
                .id(1)
                .email("ana@lar.com")
                .senhaHash("hash")
                .bloqueado(true)
                .build();

        when(usuarioRepository.findByEmail("ana@lar.com")).thenReturn(Optional.of(usuario));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> authController.login(new AuthController.LoginRequest("ana@lar.com", "123456")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verifyNoInteractions(passwordEncoder, jwtService);
    }
}
