package com.financaslar.backend.repository;

import com.financaslar.backend.model.TipoTransacao;
import com.financaslar.backend.model.Transacao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface TransacaoRepository extends JpaRepository<Transacao, Integer> {

    List<Transacao> findByUsuarioIdOrderByDataOcorrenciaDesc(Integer usuarioId);

    List<Transacao> findByUsuarioIdAndTipo(Integer usuarioId, TipoTransacao tipo);

    List<Transacao> findByUsuarioIdAndDataOcorrenciaBetweenOrderByDataOcorrenciaDesc(
            Integer usuarioId,
            LocalDate inicio,
            LocalDate fim
    );
}
