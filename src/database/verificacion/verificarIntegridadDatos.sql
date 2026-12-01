SELECT 'Hay 5 categorias' AS regla,
  IF(COUNT(*) = 5, 'Cumple', 'No cumple') AS resultado
FROM categorias;

SELECT 'Hay 10 usuarios' AS regla,
  IF(COUNT(*) = 10, 'Cumple', 'No cumple') AS resultado
FROM usuarios;

SELECT 'Hay 150 incidentes historicos' AS regla,
  IF(COUNT(*) >= 150, 'Cumple', 'No cumple') AS resultado
FROM incidentes;

SELECT CONCAT('La categoria ', categorias.nombre, ' tiene incidentes') AS regla,
  IF(COUNT(incidentes.id) > 0, 'Cumple', 'No cumple') AS resultado
FROM categorias
LEFT JOIN incidentes ON incidentes.idCategoria = categorias.id
GROUP BY categorias.id, categorias.nombre;

SELECT CONCAT('Hay incidentes en estado ', estados.estado) AS regla,
  IF(COUNT(incidentes.id) > 0, 'Cumple', 'No cumple') AS resultado
FROM (
  SELECT 'Abierto' AS estado UNION ALL SELECT 'En progreso' UNION ALL SELECT 'Resuelto' UNION ALL SELECT 'Cerrado'
) AS estados
LEFT JOIN incidentes ON incidentes.estado = estados.estado
GROUP BY estados.estado;

SELECT CONCAT('Hay incidentes de prioridad ', prioridades.prioridad) AS regla,
  IF(COUNT(incidentes.id) > 0, 'Cumple', 'No cumple') AS resultado
FROM (
  SELECT 'Baja' AS prioridad UNION ALL SELECT 'Media' UNION ALL SELECT 'Alta' UNION ALL SELECT 'Critica'
) AS prioridades
LEFT JOIN incidentes ON incidentes.prioridad = prioridades.prioridad
GROUP BY prioridades.prioridad;

SELECT 'Incidentes resueltos o cerrados con fecha de cierre valida' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM incidentes
WHERE estado IN ('Resuelto', 'Cerrado')
  AND (fechaCierre IS NULL OR fechaCierre < fechaCreacion);

SELECT 'Incidentes abiertos o en progreso sin fecha de cierre' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM incidentes
WHERE estado IN ('Abierto', 'En progreso')
  AND fechaCierre IS NOT NULL;

SELECT 'Incidentes con categoria existente' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM incidentes
LEFT JOIN categorias ON categorias.id = incidentes.idCategoria
WHERE categorias.id IS NULL;

SELECT 'Incidentes con responsable existente' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM incidentes
LEFT JOIN usuarios ON usuarios.id = incidentes.idUsuarioResponsable
WHERE usuarios.id IS NULL;

SELECT 'Titulos de incidentes sin repetir' AS regla,
  IF(COUNT(*) = COUNT(DISTINCT titulo), 'Cumple', 'No cumple') AS resultado
FROM incidentes;

SELECT 'Fuentes de respuesta apuntan a articulos existentes' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM fuentes_respuesta
LEFT JOIN articulos_conocimiento ON articulos_conocimiento.id = fuentes_respuesta.idArticulo
WHERE articulos_conocimiento.id IS NULL;

SELECT 'Calificaciones dentro del rango 1 a 5' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM calificaciones
WHERE puntuacion NOT BETWEEN 1 AND 5;
