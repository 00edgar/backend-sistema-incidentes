# Mapa de archivos de la base de datos por responsable

Archivos agrupados por responsable. Los que contienen `TODO` son los que hay que programar. Las migraciones y los scripts de MySQL local ya vienen resueltos y verificados con pruebas.

## Dev1

| Archivo | Historia ClickUp | RF |
|---|---|---|
| `seeds/datosArticulosConocimiento.sql` | 1.4.1 y 1.4.2 | RF02 |
| `verificacion/verificarArticulosConocimiento.sql` | 1.4.2 | RF02 |
| `scripts/ejecutarScriptSql.js` | 1.4.2 | RF02 |
| `scripts/mysqlLocal/` | 1.2 | Transversal |
| `docs/diagramas/` | 3.10.1 | Transversal |
| `pruebas/pruebasDiagramaEntidadRelacion.test.js` | 3.10.1 | Transversal |

## Dev2

| Archivo | Historia ClickUp | RF |
|---|---|---|
| `migraciones/001_crearCatalogos.sql` a `migraciones/004_crearAsistenteInteligente.sql` | 1.5.2 y 1.6.1 | RF01-RF08 |
| `scripts/migrar.js` y `scripts/migraciones/ejecutorMigraciones.js` | 1.6.1 | RF01-RF08 |
| `analitica/consultasIndicadores.sql` | 2.4 | RF06 |
| `seeds/datosCatalogos.sql` | 1.7.1 | RF01, RF06 |
| `seeds/datosIncidentesHistoricos.sql` | 1.7.2 | RF01, RF06 |
| `scripts/cargarDatosIniciales.js` | 1.7.2 | RF01, RF06 |
| `verificacion/verificarIndicadoresContraDatos.sql` | 2.4.3 | RF06 |
| `verificacion/verificarIntegridadDatos.sql` | 1.6.2 | RF01-RF08 |
