# backend-sistema-incidentes

API REST (Node.js + Express + MySQL) del sistema inteligente de analisis de incidentes tecnologicos. Arquitectura hexagonal (puertos y adaptadores).

## Repositorios del proyecto
| Repositorio | Contenido |
|---|---|
| `backend-sistema-incidentes` (este) | API, flujos de n8n, documentacion transversal |
| `frontend-sistema-incidentes` | HTML, CSS y JavaScript |
| `base-datos-sistema-incidentes` | Migraciones SQL, datos iniciales, consultas analiticas, verificaciones y scripts de MySQL local |

## Estructura
```
src/dominio/        entidades, constantes, reglas, errores
src/aplicacion/     casosDeUso/ y puertos/salida/
src/adaptadores/    entrada/http (rutas, controladores, esquemasValidacion, middlewares) y salida (persistencia/mysql, orquestadorN8n)
src/configuracion/  variablesEntorno, clienteMySql, contenedorDependencias
n8n/flujos/         workflows exportados (Flujo 1 y Flujo 2)
scripts/            infraestructuraLocal/ (instalar, iniciar, detener y verificar Qdrant y n8n)
pruebas/            pruebas unitarias y de integracion (node:test)
docs/               arquitectura, convenciones, decisiones tecnicas, contratos n8n, pruebas, informe, evidencias de API
```

## Puesta en marcha
1. Instalar y preparar MySQL 8 desde el repositorio `base-datos-sistema-incidentes` y aplicar las migraciones con `npm run migrar` (ver `docs/instalacionLocal.md`).
2. En este repositorio: copiar `.env.example` a `.env`, completarlo y ejecutar `npm ci`.
3. `npm run infraestructura:instalar`, `npm run infraestructura:iniciar` y `npm run infraestructura:verificar` para Qdrant y n8n.
4. `npm run desarrollo` y abrir http://localhost:3000/api/salud (sin base de datos) y http://localhost:3000/api/salud/base-datos (verifica MySQL; responde 503 si no esta disponible).

Los endpoints sin programar responden `501`. Cada archivo indica su responsable y su historia de ClickUp en la cabecera; el mapa esta en `docs/mapaArchivosPorTarea.md`.

## Acceso a datos
- `src/configuracion/clienteMySql.js` crea un pool de `mysql2` con `consultar`, `ejecutar`, `ejecutarEnTransaccion`, `verificarConexion` y `cerrar`. Todas las sentencias usan parametros (`?`), nunca concatenacion.
- Los errores de MySQL se traducen en `traductorErroresMySql.js`: duplicado y registro en uso responden `409`, violaciones de integridad (llave foranea, CHECK, nulo, longitud, valor fuera de catalogo) responden `400` y la base no disponible responde `503`.
- El servidor cierra el pool al recibir `SIGINT` o `SIGTERM`.

## Normas
- Convenciones de codigo, base de datos y Git: `docs/convenciones.md`.
- Arquitectura: `docs/arquitectura.md`. Decisiones tecnicas: `docs/decisionesTecnicas.md`.
- Credenciales solo en variables de entorno.
