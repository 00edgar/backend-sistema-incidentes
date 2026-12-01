# Convenciones

## Codigo
- Archivos y variables en espanol, camelCase y autodescriptivos: `ejemploProyecto.js`.
- Clases en PascalCase, constantes en MAYUSCULAS_CON_GUION_BAJO.
- Sin comentarios en el codigo.
- Excepciones por herramienta: `package.json`, `README.md`, `.env.example`.
- Credenciales solo en variables de entorno.
- SQL siempre con parametros (`?`), nunca concatenado.

| Tipo | Prefijo | Ejemplo |
|---|---|---|
| Caso de uso | `casoDeUso` | `casoDeUsoRegistrarIncidente.js` |
| Puerto de salida | `puerto` | `puertoRepositorioIncidentes.js` |
| Repositorio MySQL | `repositorio...MySql` | `repositorioIncidentesMySql.js` |
| Cliente n8n | `clienteN8n` | `clienteN8nAsistenteRag.js` |
| Controlador | `controlador` | `controladorIncidentes.js` |
| Rutas | `rutas` | `rutasIncidentes.js` |
| Esquema de validacion | `esquema` | `esquemaCrearIncidente.js` |
| Regla de negocio | `regla` | `reglaPuntuacionCalificacion.js` |
| Servicio del frontend | `servicio` | `servicioIncidentes.js` |
| Pagina del frontend | `pagina` | `paginaGestionIncidentes.js` |

## Base de datos
- Migraciones: `NNN_nombreEnCamelCase.sql`, consecutivas. Una migracion aplicada no se edita: se agrega otra.
- Tablas en minusculas con guion bajo (`articulos_conocimiento`), columnas en camelCase y restricciones con prefijo `pk_`, `fk_`, `uq_`, `ck_`, `ix_`.

## Git
- Ramas: `main` (estable), `develop` (integracion) y ramas de trabajo `feature/<historia>-<descripcion>`, `fix/<descripcion>`.
- Commits atomicos en espanol con formato convencional: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. Ejemplo: `feat(incidentes): validar la transicion de estado`.
- Sin iconos en los mensajes.
- Todo cambio entra por Pull Request a `develop` con la plantilla `.github/pull_request_template.md`.
- Revision cruzada: Dev1 revisa a Dev3, Dev2 revisa a Dev1, Dev3 revisa a Dev2.
- Cierre de cada dia: merge a `develop` y demo corta. Dia 3: merge a `main` y etiqueta de release.

## Estados
| Entidad | Valores |
|---|---|
| Incidente | Abierto, En progreso, Resuelto, Cerrado |
| Prioridad | Baja, Media, Alta, Critica |
| Consulta al asistente | Pendiente, Respondida, Sin resultados, Error |
| Articulo | Activo, Inactivo (solo los activos y verificados son fuentes) |
