CREATE TABLE IF NOT EXISTS consultas_asistente (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idIncidente INT UNSIGNED NOT NULL,
  pregunta TEXT NOT NULL,
  fecha DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  estado ENUM('Pendiente', 'Respondida', 'Sin resultados', 'Error') NOT NULL DEFAULT 'Pendiente',
  CONSTRAINT pk_consultas_asistente PRIMARY KEY (id),
  CONSTRAINT fk_consultas_asistente_incidente FOREIGN KEY (idIncidente) REFERENCES incidentes (id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT ck_consultas_asistente_pregunta_no_vacia CHECK (CHAR_LENGTH(TRIM(pregunta)) > 0),
  INDEX ix_consultas_asistente_incidente_fecha (idIncidente, fecha),
  INDEX ix_consultas_asistente_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS respuestas_asistente (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idConsulta INT UNSIGNED NOT NULL,
  respuesta TEXT NOT NULL,
  fecha DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT pk_respuestas_asistente PRIMARY KEY (id),
  CONSTRAINT fk_respuestas_asistente_consulta FOREIGN KEY (idConsulta) REFERENCES consultas_asistente (id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT ck_respuestas_asistente_respuesta_no_vacia CHECK (CHAR_LENGTH(TRIM(respuesta)) > 0),
  INDEX ix_respuestas_asistente_consulta (idConsulta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS fuentes_respuesta (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idRespuesta INT UNSIGNED NOT NULL,
  idArticulo INT UNSIGNED NOT NULL,
  similitud DOUBLE NOT NULL,
  CONSTRAINT pk_fuentes_respuesta PRIMARY KEY (id),
  CONSTRAINT uq_fuentes_respuesta_respuesta_articulo UNIQUE (idRespuesta, idArticulo),
  CONSTRAINT fk_fuentes_respuesta_respuesta FOREIGN KEY (idRespuesta) REFERENCES respuestas_asistente (id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT fk_fuentes_respuesta_articulo FOREIGN KEY (idArticulo) REFERENCES articulos_conocimiento (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_fuentes_respuesta_similitud_rango CHECK (similitud >= 0 AND similitud <= 1),
  INDEX ix_fuentes_respuesta_articulo (idArticulo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS calificaciones (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idRespuesta INT UNSIGNED NOT NULL,
  puntuacion TINYINT UNSIGNED NOT NULL,
  comentario VARCHAR(500) NULL,
  CONSTRAINT pk_calificaciones PRIMARY KEY (id),
  CONSTRAINT fk_calificaciones_respuesta FOREIGN KEY (idRespuesta) REFERENCES respuestas_asistente (id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT ck_calificaciones_puntuacion_rango CHECK (puntuacion BETWEEN 1 AND 5),
  INDEX ix_calificaciones_respuesta (idRespuesta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
