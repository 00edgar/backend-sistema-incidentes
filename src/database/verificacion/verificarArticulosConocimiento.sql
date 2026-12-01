SELECT 'Hay 25 articulos' AS regla,
  IF(COUNT(*) = 25, 'Cumple', 'No cumple') AS resultado
FROM articulos_conocimiento;

SELECT CONCAT('Hay 5 articulos en ', categoria) AS regla,
  IF(total = 5, 'Cumple', 'No cumple') AS resultado
FROM (
  SELECT categorias.nombre AS categoria, COUNT(articulos.id) AS total
  FROM (
    SELECT 'Software' AS nombre UNION ALL SELECT 'Hardware' UNION ALL SELECT 'Conectividad'
    UNION ALL SELECT 'Aplicaciones' UNION ALL SELECT 'Servicios informáticos'
  ) AS categorias
  LEFT JOIN articulos_conocimiento AS articulos ON articulos.titulo LIKE CONCAT('[', categorias.nombre, '] %')
  GROUP BY categorias.nombre
) AS conteo;

SELECT 'Todos los titulos llevan categoria entre corchetes' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM articulos_conocimiento
WHERE titulo NOT REGEXP '^\\[(Software|Hardware|Conectividad|Aplicaciones|Servicios informáticos)\\] ';

SELECT 'Titulos sin repetir' AS regla,
  IF(COUNT(*) = COUNT(DISTINCT titulo), 'Cumple', 'No cumple') AS resultado
FROM articulos_conocimiento;

SELECT 'Titulo, problema, sintomas, causa y solucion con contenido' AS regla,
  IF(COUNT(*) = 0, 'Cumple', 'No cumple') AS resultado
FROM articulos_conocimiento
WHERE CHAR_LENGTH(TRIM(titulo)) = 0
  OR CHAR_LENGTH(TRIM(problema)) = 0
  OR CHAR_LENGTH(TRIM(sintomas)) = 0
  OR CHAR_LENGTH(TRIM(causa)) = 0
  OR CHAR_LENGTH(TRIM(solucion)) = 0;

SELECT CONCAT('Hay articulos ', estado, IF(verificado = 1, ' verificados', ' sin verificar')) AS regla,
  IF(total > 0, 'Cumple', 'No cumple') AS resultado
FROM (
  SELECT combinaciones.estado, combinaciones.verificado, COUNT(articulos.id) AS total
  FROM (
    SELECT 'Activo' AS estado, 1 AS verificado
    UNION ALL SELECT 'Activo', 0
    UNION ALL SELECT 'Inactivo', 0
  ) AS combinaciones
  LEFT JOIN articulos_conocimiento AS articulos
    ON articulos.estado = combinaciones.estado AND articulos.verificado = combinaciones.verificado
  GROUP BY combinaciones.estado, combinaciones.verificado
) AS conteo;

SELECT 'Cada categoria tiene al menos 3 articulos activos y verificados' AS regla,
  IF(COUNT(*) = 5 AND MIN(total) >= 3, 'Cumple', 'No cumple') AS resultado
FROM (
  SELECT SUBSTRING_INDEX(SUBSTRING_INDEX(titulo, ']', 1), '[', -1) AS categoria, COUNT(*) AS total
  FROM articulos_conocimiento
  WHERE estado = 'Activo' AND verificado = 1
  GROUP BY categoria
) AS elegibles;
