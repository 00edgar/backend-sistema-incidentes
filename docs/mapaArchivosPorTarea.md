# Mapa de archivos por responsable

Los metodos que lanzan `ErrorNoImplementado` son los que hay que programar. En un archivo compartido, la columna Parte indica lo que corresponde a cada responsable.

## Dev1

| Archivo | Parte | Historia ClickUp | RF |
|---|---|---|---|
| `src/commands/infraestructuraLocal/` | Todo | 1.2 | Transversal |
| `src/commands/mysqlLocal/` | Todo | 1.2 | Transversal |
| `src/commands/ejecutarScriptSql.js` | Todo | 1.4.2 | RF02 |
| `src/commands/n8n/flujos/flujoIndexacionArticulos.json` | Todo | 2.1 | RF03 |
| `src/commands/n8n/flujos/flujoBusquedaSemantica.json` | Todo | 2.2 | RF04 |
| `src/commands/busquedaSemantica/` | Todo | 2.2 | RF04 |
| `src/commands/proveedorModelo/` y `src/commands/proveedorModeloLocal/` | Todo | 2.2 | RF04 |
| `src/database/seeds/datosArticulosConocimiento.sql` | Todo | 1.4.1 y 1.4.2 | RF02 |
| `src/database/verificacion/verificarArticulosConocimiento.sql` | Todo | 1.4.2 | RF02 |
| `src/services/clienteN8nIndexacion.js` | Todo | 2.1.3 | RF03 |
| `src/services/servicioArticulos.js` | `solicitarIndexacion` | 2.1.3 | RF03 |
| `src/factories/fabricaRutasArticulos.js` | `POST /articulos/indexacion` | 2.1.3 | RF03 |
| `src/utils/esquemas.js` | `esquemaSolicitarIndexacion` | 2.1.3 | RF03 |
| `src/models/constantes.js` | Modos de indexacion | 2.1.3 | RF03 |
| `docs/baseDatos/diagramas/` y `tests/database/pruebasDiagramaEntidadRelacion.test.js` | Todo | 3.10.1 | Transversal |
| `docs/` | Arquitectura, convenciones, decisiones y diagramas | 1.3.1 y 3.10.1 | Transversal |

## Dev2

| Archivo | Parte | Historia ClickUp | RF |
|---|---|---|---|
| `src/database/clienteMySql.js` y `src/database/configuracionConexion.js` | Todo | 1.8.2 | Transversal |
| `src/database/traductorErroresMySql.js` | Todo | 1.8.2 | Transversal |
| `src/database/migraciones/` | `001` a `004` | 1.5.2 y 1.6.1 | RF01 a RF08 |
| `src/database/ejecutorMigraciones.js` y `src/commands/migrar.js` | Todo | 1.6.1 | RF01 a RF08 |
| `src/database/analitica/consultasIndicadores.sql` | Todo | 2.4 | RF06 |
| `src/database/seeds/datosCatalogos.sql` | Todo | 1.7.1 | RF01, RF06 |
| `src/database/seeds/datosIncidentesHistoricos.sql` | Todo | 1.7.2 | RF01, RF06 |
| `src/commands/cargarDatosIniciales.js` | Todo | 1.7.2 | RF01, RF06 |
| `src/database/verificacion/verificarIndicadoresContraDatos.sql` | Todo | 2.4.3 | RF06 |
| `src/database/verificacion/verificarIntegridadDatos.sql` | Todo | 1.6.2 | RF01 a RF08 |
| `src/repositories/repositorioIndicadores.js` | Todo | 2.4 y 2.5 | RF06, RF07 |
| `src/repositories/repositorioCalificaciones.js` | Todo | 2.6.2 | RF08 |
| `src/repositories/repositorioConsultasAsistente.js` | `listarPorIncidente` | 2.6.1 | RF08 |
| `src/services/servicioIndicadores.js` | Todo | 2.5.1 | RF06, RF07 |
| `src/services/servicioAsistente.js` | `obtenerHistorial` y `calificarRespuesta` | 2.6.1 y 2.6.2 | RF08 |
| `src/factories/fabricaRutasIndicadores.js` | Todo | 2.5.1 | RF06, RF07 |
| `src/factories/fabricaRutasAsistente.js` | Historial y calificaciones | 2.6.1 y 2.6.2 | RF08 |
| `src/utils/esquemas.js` | `esquemaFiltrosIndicadores`, `esquemaCalificarRespuestaAsistente` | 2.5.1 y 2.6.2 | RF06 a RF08 |
| `src/models/constantes.js` | Estados, prioridades y puntuacion | 1.5.2 y 2.6.2 | RF01, RF08 |
| `src/models/reglas.js` | `validarPuntuacion` | 2.6.2 | RF08 |

## Dev3

| Archivo | Parte | Historia ClickUp | RF |
|---|---|---|---|
| `package.json` | Todo | 1.8.2 | Transversal |
| `src/index.js` | Todo | 1.8.2 | Transversal |
| `src/config/variablesEntorno.js` | Todo | 1.8.2 | Transversal |
| `src/factories/fabricaAplicacion.js`, `fabricaRepositorios.js`, `fabricaServicios.js` y `fabricaServidor.js` | Todo | 1.8.2 | Transversal |
| `src/models/errores.js` | Todo | 1.8.2 | Transversal |
| `src/utils/validador.js` y `src/utils/manejadorErrores.js` | Todo | 1.8.2 | Transversal |
| `src/factories/fabricaRutasSalud.js` | Todo | 1.8.2 | Transversal |
| `src/factories/fabricaRutasIncidentes.js` | Todo | 1.9 | RF01 |
| `src/factories/fabricaRutasCatalogos.js` | Todo | 1.10.1 | RF01 |
| `src/factories/fabricaRutasArticulos.js` | Listar, crear, editar y cambiar estado | 1.10.2 | RF02 |
| `src/factories/fabricaRutasAsistente.js` | Solicitar asistencia | 2.7.2 | RF05 |
| `src/utils/esquemas.js` | Esquemas de incidentes, articulos y asistencia | 1.8.1, 1.8.3 y 2.7.1 | RF01, RF02, RF05 |
| `src/services/servicioIncidentes.js` | Todo | 1.9 | RF01 |
| `src/services/servicioCatalogos.js` | Todo | 1.10.1 | RF01 |
| `src/services/servicioArticulos.js` | `listar`, `crear`, `editar`, `cambiarEstado` | 1.10.2 | RF02, RF03 |
| `src/services/servicioAsistente.js` | `solicitarAsistencia` | 2.7.1, 2.7.2 y 2.7.3 | RF05, RF08 |
| `src/services/clienteN8nAsistenteRag.js` | Todo | 2.7.2 | RF05 |
| `src/commands/n8n/flujos/flujoAsistenciaRag.json` | Todo | 2.7.2 | RF04, RF05 |
| `src/repositories/repositorioIncidentes.js` | `crear`, `listar`, `actualizarEstado` | 1.9 | RF01 |
| `src/repositories/repositorioUsuarios.js` | Todo | 1.10.1 | RF01 |
| `src/repositories/repositorioCategorias.js` | Todo | 1.10.1 | RF01 |
| `src/repositories/repositorioArticulos.js` | Todo | 1.10.2 | RF02 |
| `src/repositories/repositorioConsultasAsistente.js` | `crearPendiente`, `registrarRespuesta`, `actualizarEstado` | 2.7.3 | RF05, RF08 |
| `src/models/constantes.js` | Estados de articulo y de consulta | 1.10.2 y 2.7.2 | RF02, RF05 |
| `src/models/reglas.js` | `esTransicionPermitida`, `esArticuloElegibleComoFuente` | 1.9.2 y 1.10.2 | RF01, RF02 |
| `tests/factories/pruebaSaludServidor.test.js` | Todo | 1.8.2 | Transversal |
| `tests/models/pruebasReglasDeNegocio.test.js` | Transiciones y articulos elegibles | 1.9.2 y 1.10.2 | RF01, RF02 |
