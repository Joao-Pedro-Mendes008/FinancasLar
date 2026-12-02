package com.financaslar.backend.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "usuarios", schema = "public")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "nome", length = 100, nullable = false)
    private String nome;

    @Column(name = "email", length = 150, nullable = false, unique = true)
    private String email;

    @Column(name = "senha_hash", columnDefinition = "text", nullable = false)
    private String senhaHash;

    @Builder.Default
    @Column(name = "score_credito")
    private Integer scoreCredito = 0;

    @Builder.Default
    @Column(name = "tentativas_login")
    private Integer tentativasLogin = 0;

    @Builder.Default
    @Column(name = "bloqueado")
    private Boolean bloqueado = false;

    @Builder.Default
    @Column(name = "tema_visual", length = 20, nullable = false)
    private String temaVisual = "padrao";

    @Builder.Default
    @Column(name = "modo_escuro", nullable = false)
    private Boolean modoEscuro = false;

    @CreationTimestamp
    @Column(name = "criado_em", updatable = false)
    private LocalDateTime criadoEm;

    @Builder.Default
    @OneToMany(mappedBy = "usuario", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Transacao> transacoes = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "usuario", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AlertaMercado> alertasMercado = new ArrayList<>();
}