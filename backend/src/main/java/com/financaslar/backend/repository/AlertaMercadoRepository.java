package com.financaslar.backend.repository;

import com.financaslar.backend.model.AlertaMercado;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AlertaMercadoRepository extends JpaRepository<AlertaMercado, Integer> {

    List<AlertaMercado> findByUsuarioIdAndAtivoTrueOrderByIdDesc(Integer usuarioId);

    List<AlertaMercado> findByUsuarioIdOrderByIdDesc(Integer usuarioId);

    List<AlertaMercado> findByTickerAndAtivoTrue(String ticker);
}
