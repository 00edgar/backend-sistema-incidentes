# Uso de IA en el proyecto

> Registro de apoyo de IA para las tareas 2.5 y 2.6. Las propuestas se revisan y prueban antes de integrarse.

## Principio de tutoria tecnica
La IA apoya la implementacion y las pruebas; el equipo revisa el codigo, valida su comportamiento y responde por el resultado integrado.

## Herramientas de IA usadas
| Herramienta | Para que se uso | Quien |
|---|---|---|
| Copilot en VS Code | Apoyo para implementar consultas de indicadores, historial, calificaciones, pruebas y documentacion | Dev2 |

## Participacion de la IA por componente
| Componente | Que hizo la IA | Que hizo el equipo |
|---|---|---|
| Tarea 2.5.1: indicadores RF06 y RF07 | Completo `esquemaFiltrosIndicadores.js`, `repositorioIndicadoresMySql.js` y los siete casos de uso. Las consultas usan `incidentes`, `categorias`, filtros parametrizados, estados del dominio y calculos en MySQL. | Dev2 debe revisar las consultas y contrastar los resultados con la base MySQL del proyecto. |
| Tarea 2.5.2: pruebas de indicadores | Creo `pruebasIndicadores.test.js` para rutas, filtros, validaciones, porcentajes y resultados vacios, y `pruebasIndicadoresMySql.integracion.test.js` para ejecutar consultas con MySQL cuando esta disponible. Agrego el comando `npm test` en `package.json`. | Dev2 debe ejecutar las pruebas de integracion con sus credenciales MySQL locales. |
| Tarea 2.6.1: historial RF08 | Completo `casoDeUsoObtenerHistorialAsistencias.js` y `repositorioConsultasAsistenteMySql.js`; agrego la consulta de incidente por ID en `repositorioIncidentesMySql.js`. El historial incluye respuestas, articulos fuente, similitud y calificacion. | Dev2 debe verificar el contrato del historial con el equipo de base de datos. |
| Tarea 2.6.2: calificacion RF08 | Completo `esquemaCalificarRespuestaAsistente.js`, `casoDeUsoCalificarRespuestaAsistente.js`, `puertoRepositorioCalificaciones.js`, `repositorioCalificacionesMySql.js` y `reglaPuntuacionCalificacion.js`. Creo `pruebasHistorialCalificaciones.test.js` y activo la prueba de la regla en `pruebasReglasDeDominio.test.js`. | Dev2 debe revisar la persistencia y ejecutar pruebas contra MySQL. |
| Documentacion de API | Actualizo `docs/api/evidenciasApi.md` con las rutas, parametros y ejemplos de respuesta de los endpoints trabajados. | Dev2 debe mantener la documentacion alineada con cambios futuros. |

## Decisiones tecnicas apoyadas por IA
| Fecha | Decision | Alternativas | Quien decidio |
|---|---|---|---|
| 2026-11-30 | Ejecutar los indicadores con consultas MySQL parametrizadas y con los nombres de tablas y columnas de las migraciones (`incidentes`, `categorias`, `fechaCierre`, `idCategoria`). | Calcular las cifras en JavaScript o usar nombres de una tabla distinta. | Dev2, segun el esquema MySQL existente. |
| 2026-11-30 | Tratar `fechaFin` como inclusiva con un limite exclusivo al inicio del dia siguiente; agrupar semanas con `YEARWEEK(fechaCreacion, 1)`. | Comparar `fechaFin` a medianoche o agrupar semanas como texto. | Dev2. |
| 2026-11-30 | Validar puntuaciones como numeros JSON enteros de 1 a 5 y limitar comentarios a 500 caracteres. | Convertir texto numerico o aceptar decimales. | Dev2, segun RF08 y el esquema MySQL. |
| 2026-11-30 | Serializar la creacion de calificaciones bloqueando la fila de respuesta dentro de una transaccion, porque la migracion actual no declara una llave unica por respuesta. | Confiar solo en una consulta previa de duplicados. | Dev2. |

## Registro diario
- Dia 3 (30/11): implementacion de las tareas 2.5 y 2.6, pruebas automatizadas y documentacion de endpoints. Las pruebas de integracion que requieren MySQL quedaron omitidas porque no hay `MYSQL_USUARIO` configurado en este entorno.
