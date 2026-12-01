CREATE TABLE IF NOT EXISTS articulos_conocimiento (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  titulo VARCHAR(200) NOT NULL,
  problema TEXT NOT NULL,
  sintomas TEXT NOT NULL,
  causa TEXT NOT NULL,
  solucion TEXT NOT NULL,
  fecha DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  estado ENUM('Activo', 'Inactivo') NOT NULL DEFAULT 'Activo',
  verificado TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT pk_articulos_conocimiento PRIMARY KEY (id),
  CONSTRAINT ck_articulos_titulo_no_vacio CHECK (CHAR_LENGTH(TRIM(titulo)) > 0),
  CONSTRAINT ck_articulos_problema_no_vacio CHECK (CHAR_LENGTH(TRIM(problema)) > 0),
  CONSTRAINT ck_articulos_solucion_no_vacia CHECK (CHAR_LENGTH(TRIM(solucion)) > 0),
  CONSTRAINT ck_articulos_verificado_booleano CHECK (verificado IN (0, 1)),
  INDEX ix_articulos_estado_verificado (estado, verificado),
  INDEX ix_articulos_fecha (fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
