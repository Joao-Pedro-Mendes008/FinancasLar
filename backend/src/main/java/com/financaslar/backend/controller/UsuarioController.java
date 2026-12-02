package com.financaslar.backend.controller;

import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.service.UsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    public record RegistrarUsuarioRequest(String nome, String email, String senha) {}
    public record AtualizarScoreRequest(Integer scoreCredito) {}
    public record UsuarioResponse(Integer id, String nome, String email, Integer scoreCredito, LocalDateTime criadoEm) {
        public static UsuarioResponse fromEntity(Usuario usuario) {
            return new UsuarioResponse(
                    usuario.getId(),
                    usuario.getNome(),
                    usuario.getEmail(),
                    usuario.getScoreCredito(),
                    usuario.getCriadoEm()
            );
        }
    }

    @PostMapping("/registrar")
    public ResponseEntity<UsuarioResponse> registrar(@RequestBody RegistrarUsuarioRequest request) {
        Usuario criado = usuarioService.registrar(request.nome(), request.email(), request.senha());
        return ResponseEntity.status(HttpStatus.CREATED).body(UsuarioResponse.fromEntity(criado));
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponse> perfil(@AuthenticationPrincipal Usuario usuarioLogado) {
        Usuario atualizado = usuarioService.buscarPorId(usuarioLogado.getId());
        return ResponseEntity.ok(UsuarioResponse.fromEntity(atualizado));
    }

    @PatchMapping("/score")
    public ResponseEntity<UsuarioResponse> atualizarScore(@AuthenticationPrincipal Usuario usuarioLogado,
                                                          @RequestBody AtualizarScoreRequest request) {
        Usuario atualizado = usuarioService.atualizarScoreCredito(usuarioLogado.getId(), request.scoreCredito());
        return ResponseEntity.ok(UsuarioResponse.fromEntity(atualizado));
    }
}