package com.financaslar.backend.service;

import com.financaslar.backend.model.Usuario;
import com.financaslar.backend.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Set<String> TEMAS_VALIDOS =
            Set.of("padrao", "mojangles", "frutiger-aero");

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Usuario registrar(String nome, String email, String senhaPura) {
        String nomeLimpo = nome == null ? "" : nome.trim();
        String emailNormalizado = email == null ? "" : email.trim().toLowerCase();

        if (nomeLimpo.length() < 2 || nomeLimpo.length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O nome deve ter entre 2 e 100 caracteres.");
        }
        if (emailNormalizado.isEmpty() || emailNormalizado.length() > 150
                || !EMAIL_PATTERN.matcher(emailNormalizado).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido.");
        }
        if (senhaPura == null || senhaPura.length() < 6 || senhaPura.length() > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A senha deve ter entre 6 e 72 caracteres.");
        }

        if (usuarioRepository.existsByEmail(emailNormalizado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }

        Usuario usuario = Usuario.builder()
                .nome(nomeLimpo)
                .email(emailNormalizado)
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
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O score de crédito deve estar entre 0 e 1000.");
        }

        Usuario usuario = buscarPorId(usuarioId);
        usuario.setScoreCredito(novoScore);
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public Usuario atualizarPreferenciasTema(Integer usuarioId, String temaVisual, Boolean modoEscuro) {
        Usuario usuario = buscarPorId(usuarioId);

        if (temaVisual != null && !temaVisual.isBlank()) {
            String tema = temaVisual.trim().toLowerCase();
            if (!TEMAS_VALIDOS.contains(tema)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tema visual inválido.");
            }
            usuario.setTemaVisual(tema);
        } else if (usuario.getTemaVisual() == null) {
            usuario.setTemaVisual("padrao");
        }

        if (modoEscuro != null) {
            usuario.setModoEscuro(modoEscuro);
        }

        return usuarioRepository.save(usuario);
    }

    @Transactional
    public void registrarFalhaLogin(String email) {
        if (email == null || email.isBlank()) {
            return;
        }
        String emailNormalizado = email.trim().toLowerCase();
        usuarioRepository.findByEmail(emailNormalizado).ifPresent(usuario -> {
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
