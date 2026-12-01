# Arquitectura

Backend en capas simples. Cada capa tiene una carpeta en `src/` y solo llama a la que tiene debajo.

```mermaid
flowchart LR
  FE["Frontend HTML/CSS/JS"] --> R["factories: rutas por tema"]
  R --> S["services: logica de cada tema"]
  S --> REP["repositories: SQL parametrizado"]
  S --> N8N["services: clientes de n8n"]
  REP --> DB[("MySQL")]
  N8N --> Q["n8n -> Qdrant + proveedor de modelos"]
```

## Carpetas (`src/`)
| Carpeta | Contenido |
|---|---|
| `index.js` | Arranque del servidor y cierre ordenado |
| `config/` | Lectura y validacion de variables de entorno |
| `models/` | Constantes, errores y reglas de negocio |
| `database/` | Cliente MySQL, traductor de errores, ejecutor de migraciones, migraciones, datos iniciales, verificaciones y consultas analiticas |
| `repositories/` | Un repositorio por tabla o grupo de tablas, con SQL parametrizado |
| `services/` | Un servicio por tema (incidentes, catalogos, articulos, asistente, indicadores) y los clientes de n8n |
| `factories/` | Armado de repositorios, servicios, rutas por tema (`fabricaRutas<Tema>.js`), aplicacion Express y servidor |
| `utils/` | Validador propio, esquemas y manejador de errores |
| `commands/` | Scripts ejecutables con `npm run`: migraciones, datos iniciales, MySQL local, Qdrant, n8n con sus flujos y busqueda semantica |

Las pruebas viven en `tests/` con las mismas carpetas que `src/`. La base de datos se gestiona completa desde este repositorio (`src/database` y `src/commands`).

## Flujo de una peticion
`Fabrica de rutas -> validarSolicitud -> Servicio -> Repositorio o cliente de n8n`

## Reglas
1. Las fabricas de rutas no tienen logica de negocio: validan, llaman al servicio y responden.
2. Los servicios no escriben SQL ni conocen Express.
3. Los repositorios no conocen HTTP.
4. Solo `factories/` conoce todas las piezas y `index.js` solo arranca el servidor.
5. El frontend solo llama al backend. n8n y Qdrant no se llaman desde el frontend, y el backend solo llama a Qdrant a traves de n8n.

## Como agregar una funcionalidad
1. Constante o regla en `models/`, si aplica.
2. Metodo en el repositorio.
3. Metodo en el servicio del tema.
4. Validacion en `utils/esquemas.js` y rutas en `factories/fabricaRutas<Tema>.js`.
5. Si es un tema nuevo, registrar repositorio y servicio en `factories/` y la fabrica de rutas en `factories/fabricaAplicacion.js`.

## Validacion de datos
`utils/validador.js` ofrece `validar(datos, reglas)` con las reglas `entero`, `texto`, `opcion`, `fecha` y `listaDe`. Convierte textos numericos, recorta espacios, descarta campos desconocidos y responde `400` con un detalle `{ campo, mensaje }` por cada campo invalido.

## Errores del API
Formato: `{ "error": { "codigo", "mensaje", "detalles" } }`.
| Codigo HTTP | Codigo de error | Causa |
|---|---|---|
| 400 | `VALIDACION_FALLIDA` | Datos de entrada invalidos o JSON mal formado |
| 400 | `INTEGRIDAD_DE_DATOS` | Llave foranea, CHECK, nulo o longitud en MySQL |
| 404 | `NO_ENCONTRADO`, `RUTA_NO_ENCONTRADA` | Recurso o ruta inexistente |
| 409 | `CONFLICTO_DE_DATOS` | Duplicado o registro en uso |
| 409 | `REGLA_DE_NEGOCIO` | Operacion no permitida |
| 501 | `NO_IMPLEMENTADO` | Endpoint pendiente |
| 502 | `SERVICIO_EXTERNO` | n8n, Qdrant o el proveedor de modelos fallan |
| 503 | `BASE_DE_DATOS_NO_DISPONIBLE` | MySQL no responde |
| 500 | `ERROR_INTERNO` | Error inesperado, sin detalles internos |

## Servicios
| Servicio | Puerto | Lo usa |
|---|---|---|
| MySQL | 3306 | Backend, mediante `mysql2` |
| n8n | 5678 | Backend, mediante webhooks |
| Qdrant | 6333 | Solo n8n |
| Proveedor de modelos | `PROVEEDOR_MODELO_URL_BASE` | Solo n8n |
