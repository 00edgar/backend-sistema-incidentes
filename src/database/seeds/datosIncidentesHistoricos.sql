-- Responsable: Dev2 | Historia ClickUp: 1.7.2 | RF01, RF06
-- Datos iniciales sinteticos: 150 incidentes historicos.
-- Los estados y prioridades varian; solo Resuelto y Cerrado tienen fechaCierre.

WITH RECURSIVE numeros AS (
  SELECT 1 AS numero
  UNION ALL
  SELECT numero + 1
  FROM numeros
  WHERE numero < 150
)
INSERT INTO incidentes (
  titulo,
  descripcion,
  idCategoria,
  prioridad,
  estado,
  fechaCreacion,
  fechaCierre,
  idUsuarioResponsable
)
SELECT
  CONCAT('Incidente historico ', LPAD(numero, 3, '0')),
  CONCAT('Registro sintetico de prueba generado para el incidente numero ', LPAD(numero, 3, '0')),
  (SELECT id
     FROM categorias
    WHERE nombre = CASE (numero - 1) % 5
                    WHEN 0 THEN 'Software'
                    WHEN 1 THEN 'Hardware'
                    WHEN 2 THEN 'Conectividad'
                    WHEN 3 THEN 'Aplicaciones'
                    ELSE 'Servicios Informaticos'
                  END),
  CASE (numero - 1) % 4
    WHEN 0 THEN 'Baja'
    WHEN 1 THEN 'Media'
    WHEN 2 THEN 'Alta'
    ELSE 'Critica'
  END,
  CASE (numero - 1) % 4
    WHEN 0 THEN 'Resuelto'
    WHEN 1 THEN 'Cerrado'
    WHEN 2 THEN 'En progreso'
    ELSE 'Abierto'
  END,
  TIMESTAMPADD(MINUTE, numero % 60,
    TIMESTAMPADD(DAY, -((numero * 7) % 180), NOW())),
  CASE
    WHEN (numero - 1) % 4 IN (0, 1)
      THEN TIMESTAMPADD(HOUR, (numero % 72) + 1,
             TIMESTAMPADD(MINUTE, numero % 60,
               TIMESTAMPADD(DAY, -((numero * 7) % 180), NOW())))
    ELSE NULL
  END,
  (SELECT id
     FROM usuarios
    WHERE correo = CASE (numero - 1) % 10
                    WHEN 0 THEN 'ana.torres@incidentes.local'
                    WHEN 1 THEN 'luis.perez@incidentes.local'
                    WHEN 2 THEN 'maria.rojas@incidentes.local'
                    WHEN 3 THEN 'carlos.diaz@incidentes.local'
                    WHEN 4 THEN 'sofia.mora@incidentes.local'
                    WHEN 5 THEN 'juan.vega@incidentes.local'
                    WHEN 6 THEN 'laura.cruz@incidentes.local'
                    WHEN 7 THEN 'pedro.leon@incidentes.local'
                    WHEN 8 THEN 'elena.soto@incidentes.local'
                    ELSE 'diego.ruiz@incidentes.local'
                  END)
FROM numeros;
