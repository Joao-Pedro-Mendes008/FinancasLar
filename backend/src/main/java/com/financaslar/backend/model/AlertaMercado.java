package com.financaslar.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "alertas_mercado", schema = "public")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AlertaMercado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(name = "ticker", length = 6, nullable = false)
    private String ticker;

    @Column(name = "preco_alvo", precision = 10, scale = 2, nullable = false)
    private BigDecimal precoAlvo;

    @Enumerated(EnumType.STRING)
    @Column(name = "intencao", length = 10, nullable = false)
    private IntencaoAlerta intencao;

    @Builder.Default
    @Column(name = "ativo")
    private Boolean ativo = true;
}