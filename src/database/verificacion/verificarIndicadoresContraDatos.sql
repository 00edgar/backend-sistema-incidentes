-- Responsable: Dev2 | Historia ClickUp: 2.4.3 | RF06
-- Comprobaciones independientes contra los datos iniciales sembrados.

-- Conteo de registros en catalogos e incidentes historicos.
SELECT
  (SELECT COUNT(*) FROM categorias) AS totalCategorias,
  (SELECT COUNT(*) FROM usuarios) AS totalUsuarios,
  (SELECT COUNT(*) FROM incidentes) AS totalIncidentes,
  (SELECT COUNT(*)
     FROM incidentes
    WHERE estado IN ('Resuelto', 'Cerrado')) AS totalResueltosOCerrados;

-- Estados y fechas obligatorias.
SELECT COUNT(*) AS incidentesResueltosConFechaInvalida
FROM incidentes
WHERE estado IN ('Resuelto', 'Cerrado')
  AND (fechaCierre IS NULL OR fechaCierre < fechaCreacion);

SELECT COUNT(*) AS incidentesConFechaCierreInconsistente
FROM incidentes
WHERE (estado NOT IN ('Resuelto', 'Cerrado') AND fechaCierre IS NOT NULL)
   OR (estado IN ('Resuelto', 'Cerrado') AND fechaCierre IS NULL);

-- Cantidad y porcentaje por categoria. La suma redondeada debe ser 100.
WITH conteoPorCategoria AS (
  SELECT categoria.id AS categoriaId,
         categoria.nombre AS nombreCategoria,
         COUNT(incidente.id) AS cantidadIncidentes,
         ROUND(
           COUNT(incidente.id) * 100.0
           / NULLIF((SELECT COUNT(*) FROM incidentes), 0),
           2
         ) AS porcentaje
  FROM categorias AS categoria
  LEFT JOIN incidentes AS incidente
    ON incidente.idCategoria = categoria.id
  GROUP BY categoria.id, categoria.nombre
)
SELECT categoriaId,
       nombreCategoria,
       cantidadIncidentes,
       porcentaje
FROM conteoPorCategoria
ORDER BY cantidadIncidentes DESC, nombreCategoria;

SELECT SUM(cantidadIncidentes) AS sumaCantidadCategorias,
       (SELECT COUNT(*) FROM incidentes) AS totalIncidentes,
       SUM(porcentajeRedondeado) AS sumaPorcentajesCategorias
FROM (
  SELECT COUNT(incidente.id) AS cantidadIncidentes,
         ROUND(
           COUNT(incidente.id) * 100.0
           / NULLIF((SELECT COUNT(*) FROM incidentes), 0),
           2
         ) AS porcentajeRedondeado
  FROM categorias AS categoria
  LEFT JOIN incidentes AS incidente
    ON incidente.idCategoria = categoria.id
  GROUP BY categoria.id
) AS categoriasCalculadas;

-- Cantidad y porcentaje por prioridad. La suma redondeada debe ser 100.
WITH conteoPorPrioridad AS (
  SELECT incidente.prioridad,
         COUNT(*) AS cantidadIncidentes,
         ROUND(
           COUNT(*) * 100.0
           / NULLIF((SELECT COUNT(*) FROM incidentes), 0),
           2
         ) AS porcentaje
  FROM incidentes AS incidente
  GROUP BY incidente.prioridad
)
SELECT prioridad,
       cantidadIncidentes,
       porcentaje
FROM conteoPorPrioridad
ORDER BY FIELD(prioridad, 'Baja', 'Media', 'Alta', 'Critica');

SELECT SUM(cantidadIncidentes) AS sumaCantidadPrioridades,
       (SELECT COUNT(*) FROM incidentes) AS totalIncidentes,
       SUM(porcentajeRedondeado) AS sumaPorcentajesPrioridades
FROM (
  SELECT COUNT(*) AS cantidadIncidentes,
         ROUND(
           COUNT(*) * 100.0
           / NULLIF((SELECT COUNT(*) FROM incidentes), 0),
           2
         ) AS porcentajeRedondeado
  FROM incidentes
  GROUP BY prioridad
) AS prioridadesCalculadas;
