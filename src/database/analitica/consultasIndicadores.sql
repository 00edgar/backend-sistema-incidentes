SET @fechaInicio = NULL;
SET @fechaFin = NULL;
SET @categoriaId = NULL;
SET @prioridad = NULL;

SELECT COUNT(*) AS totalIncidentes
FROM incidentes AS incidente
WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
  AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
  AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
  AND (@prioridad IS NULL OR incidente.prioridad = @prioridad);

WITH conteoFiltrado AS (
  SELECT COUNT(*) AS totalIncidentes
  FROM incidentes AS incidente
  WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
    AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
    AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
    AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
),
conteoCategorias AS (
  SELECT categoria.id,
         categoria.nombre,
         COUNT(incidente.id) AS cantidadIncidentes
  FROM categorias AS categoria
  LEFT JOIN incidentes AS incidente
    ON incidente.idCategoria = categoria.id
   AND (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
   AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
   AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
   AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
  GROUP BY categoria.id, categoria.nombre
)
SELECT conteoCategorias.id AS categoriaId,
       conteoCategorias.nombre AS nombreCategoria,
       conteoCategorias.cantidadIncidentes,
       ROUND(
         conteoCategorias.cantidadIncidentes * 100.0
         / NULLIF(conteoFiltrado.totalIncidentes, 0),
         2
       ) AS porcentaje
FROM conteoCategorias
CROSS JOIN conteoFiltrado
ORDER BY conteoCategorias.cantidadIncidentes DESC, conteoCategorias.nombre;

WITH conteoFiltrado AS (
  SELECT COUNT(*) AS totalIncidentes,
         SUM(CASE
               WHEN estado IN ('Resuelto', 'Cerrado') THEN 1
               ELSE 0
             END) AS cantidadResueltos
  FROM incidentes AS incidente
  WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
    AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
    AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
    AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
)
SELECT totalIncidentes,
       cantidadResueltos,
       ROUND(
         cantidadResueltos * 100.0
         / NULLIF(totalIncidentes, 0),
         2
       ) AS porcentajeResolucion
FROM conteoFiltrado;

SELECT DATE(fechaCreacion) AS fechaDia,
       COUNT(*) AS cantidadIncidentes
FROM incidentes AS incidente
WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
  AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
  AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
  AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
GROUP BY DATE(fechaCreacion)
ORDER BY fechaDia;

SELECT YEARWEEK(fechaCreacion, 1) AS semanaAnio,
       COUNT(*) AS cantidadIncidentes
FROM incidentes AS incidente
WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
  AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
  AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
  AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
GROUP BY YEARWEEK(fechaCreacion, 1)
ORDER BY semanaAnio;

SELECT categoria.id AS categoriaId,
       categoria.nombre AS nombreCategoria,
       ROUND(AVG(TIMESTAMPDIFF(
         HOUR,
         incidente.fechaCreacion,
         incidente.fechaCierre
       )), 2) AS promedioHorasResolucion
FROM categorias AS categoria
JOIN incidentes AS incidente
  ON incidente.idCategoria = categoria.id
 AND incidente.estado IN ('Resuelto', 'Cerrado')
 AND incidente.fechaCierre IS NOT NULL
 AND (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
 AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
 AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
 AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
GROUP BY categoria.id, categoria.nombre
ORDER BY promedioHorasResolucion DESC;

WITH conteoCategorias AS (
  SELECT categoria.id AS categoriaId,
         categoria.nombre AS nombreCategoria,
         COUNT(incidente.id) AS cantidadIncidentes
  FROM categorias AS categoria
  LEFT JOIN incidentes AS incidente
    ON incidente.idCategoria = categoria.id
   AND (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
   AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
   AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
   AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
  GROUP BY categoria.id, categoria.nombre
),
conteoFiltrado AS (
  SELECT COUNT(*) AS totalIncidentes
  FROM incidentes AS incidente
  WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
    AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
    AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
    AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
)
SELECT conteoCategorias.categoriaId,
       conteoCategorias.nombreCategoria,
       conteoCategorias.cantidadIncidentes,
       ROUND(
         conteoCategorias.cantidadIncidentes * 100.0
         / NULLIF(conteoFiltrado.totalIncidentes, 0),
         2
       ) AS porcentaje
FROM conteoCategorias
CROSS JOIN conteoFiltrado
ORDER BY conteoCategorias.cantidadIncidentes DESC, conteoCategorias.nombreCategoria
LIMIT 1;

WITH conteoFiltrado AS (
  SELECT COUNT(*) AS totalIncidentes
  FROM incidentes AS incidente
  WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
    AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
    AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
    AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
)
SELECT incidente.prioridad,
       COUNT(*) AS cantidadIncidentes,
       ROUND(
         COUNT(*) * 100.0
         / NULLIF(conteoFiltrado.totalIncidentes, 0),
         2
       ) AS porcentaje
FROM incidentes AS incidente
CROSS JOIN conteoFiltrado
WHERE (@fechaInicio IS NULL OR incidente.fechaCreacion >= @fechaInicio)
  AND (@fechaFin IS NULL OR incidente.fechaCreacion < DATE_ADD(@fechaFin, INTERVAL 1 DAY))
  AND (@categoriaId IS NULL OR incidente.idCategoria = @categoriaId)
  AND (@prioridad IS NULL OR incidente.prioridad = @prioridad)
GROUP BY incidente.prioridad
ORDER BY FIELD(incidente.prioridad, 'Baja', 'Media', 'Alta', 'Critica');
