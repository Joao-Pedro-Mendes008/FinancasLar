package com.financaslar.backend.service;

import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Usuario registrar(String nome, String email, String senhaPura) {
        if (usuarioRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }

        Usuario usuario = Usuario.builder()
                .nome(nome)
                .email(email.trim().toLowerCase())
                .senhaHash(passwordEncoder.encode(senhaPura))
                .build();

        return usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public Usuario buscarPorId(Integer id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
    }

    @Transactional
    public Usuario atualizarScoreCredito(Integer usuarioId, Integer novoScore) {
        if (novoScore == null || novoScore < 0 || novoScore > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O score de crédito deve estar entre 0 e 1000.");
        }

        Usuario usuario = buscarPorId(usuarioId);
        usuario.setScoreCredito(novoScore);
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public void registrarFalhaLogin(String email) {
        usuarioRepository.findByEmail(email).ifPresent(usuario -> {
            int tentativas = usuario.getTentativasLogin() + 1;
            usuario.setTentativasLogin(tentativas);
            if (tentativas >= 5) {
                usuario.setBloqueado(true);
            }
            usuarioRepository.save(usuario);
        });
    }

    @Transactional
    public void resetarTentativasLogin(Usuario usuario) {
        if (usuario.getTentativasLogin() > 0) {
            usuario.setTentativasLogin(0);
            usuarioRepository.save(usuario);
        }
    }
}