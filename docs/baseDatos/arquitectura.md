# Arquitectura de la base de datos

MySQL 8 local. Este repositorio es dueno del esquema, los datos iniciales y las verificaciones. El backend solo lee y escribe mediante repositorios MySQL que implementan sus puertos de salida (arquitectura hexagonal).

## Estructura
| Carpeta | Contenido |
|---|---|
| `migraciones/` | Esquema en SQL versionado (`NNN_nombreEnCamelCase.sql`) |
| `seeds/` | Datos iniciales idempotentes |
| `analitica/` | Consultas de los indicadores |
| `verificacion/` | Reglas de integridad y consistencia con salida `Cumple` o `No cumple` |
| `scripts/` | Ejecutor de migraciones, carga de datos y utilidades de MySQL local |
| `pruebas/` | Pruebas con `node:test` |

## Flujo
`mysql:prepararBaseDatos -> migrar -> sembrar -> verificar`

## Reglas
1. Una migracion aplicada no se edita: se agrega otra.
2. Cada migracion se registra con checksum en `registro_migraciones`.
3. Las semillas se pueden repetir sin duplicar datos.
4. Integridad en la base: llaves foraneas, unicos, CHECK e indices.

## Decisiones tecnicas
| Decision | Motivo |
|---|---|
| MySQL 8.0.16 o superior | Aplica las restricciones CHECK |
| SQL versionado y sin ORM | Control total del esquema y cambios auditables |
| Tablas en minusculas con guion bajo, columnas en camelCase | Coincide con los nombres que usa el backend |
| Categoria del articulo como prefijo del titulo | El modelo no tiene columna de categoria para articulos |
| Solo articulos activos y verificados como fuentes | Evita respuestas basadas en contenido no confiable |
