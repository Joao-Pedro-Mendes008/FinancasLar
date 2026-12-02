package com.financaslar.backend.controller;

import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.UsuarioRepository;
import com.financaslar.backend.service.JwtService;
import com.financaslar.backend.service.UsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public record LoginRequest(String email, String senha) {}

    public record LoginResponse(
            String token,
            Integer id,
            String nome,
            String email,
            Integer scoreCredito,
            String temaVisual,
            Boolean modoEscuro
    ) {}

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        if (request == null || request.email() == null || request.email().isBlank()
                || request.senha() == null || request.senha().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail e senha são obrigatórios.");
        }

        String emailNormalizado = request.email().trim().toLowerCase();

        Usuario usuario = usuarioRepository.findByEmail(emailNormalizado)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos."));

        if (Boolean.TRUE.equals(usuario.getBloqueado())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Conta bloqueada após múltiplas tentativas inválidas.");
        }

        if (!passwordEncoder.matches(request.senha(), usuario.getSenhaHash())) {
            usuarioService.registrarFalhaLogin(emailNormalizado);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
        }

        usuarioService.resetarTentativasLogin(usuario);
        String token = jwtService.gerarToken(usuario);

        return ResponseEntity.ok(new LoginResponse(
                token,
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getScoreCredito(),
                usuario.getTemaVisual() != null ? usuario.getTemaVisual() : "padrao",
                Boolean.TRUE.equals(usuario.getModoEscuro())
        ));
    }
}
