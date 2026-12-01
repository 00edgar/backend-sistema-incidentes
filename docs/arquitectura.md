# Arquitectura

Hexagonal (puertos y adaptadores). Diagramas finales en `docs/diagramas/`. El nucleo (dominio y casos de uso) no conoce Express, MySQL ni n8n: todo lo externo entra o sale por **puertos** y se implementa en **adaptadores**.

```mermaid
flowchart LR
  subgraph Entrada["Adaptadores de entrada"]
    HTTP["Rutas + Controladores + Validacion (Express)"]
  end
  subgraph Nucleo["Nucleo"]
    CU["Casos de uso (aplicacion)"]
    DOM["Dominio: entidades, reglas, constantes, errores"]
    PS["Puertos de salida (contratos)"]
  end
  subgraph Salida["Adaptadores de salida"]
    PRI["Repositorios MySQL (mysql2) -> MySQL"]
    N8N["Clientes n8n"]
  end
  FE["Frontend HTML/CSS/JS"] --> HTTP --> CU --> DOM
  CU --> PS
  PRI -. implementa .-> PS
  N8N -. implementa .-> PS
  N8N --> Q["n8n -> Qdrant + proveedor de modelos"]
```

## Capas y carpetas (`backend/src`)
| Capa | Carpeta | Regla |
|---|---|---|
| Dominio | `dominio/` (entidades, constantes, reglas, errores) | No importa nada externo |
| Aplicacion | `aplicacion/casosDeUso/`, `aplicacion/puertos/salida/` | Solo depende del dominio y de los puertos |
| Adaptadores de entrada | `adaptadores/entrada/http/` (rutas, controladores, esquemasValidacion, middlewares) | Traduce HTTP a casos de uso; sin logica de negocio |
| Adaptadores de salida | `adaptadores/salida/persistencia/mysql/`, `adaptadores/salida/orquestadorN8n/` | Implementan los puertos |
| Configuracion | `configuracion/` | Variables de entorno y raiz de composicion |

## Flujo de una peticion
`Ruta -> validarEsquema (DTO) -> Controlador -> Caso de uso -> Puerto -> Adaptador (MySQL o n8n)`

## Reglas de dependencia
1. El dominio no importa de ninguna otra carpeta.
2. Los casos de uso importan solo del dominio y de `puertos/salida`.
3. Los adaptadores importan puertos y dominio, nunca otros adaptadores.
4. Solo `configuracion/contenedorDependencias.js` conoce todas las piezas.
5. El frontend solo llama al backend. n8n y Qdrant nunca se llaman desde el frontend, y el backend solo llama a Qdrant a traves de n8n.

## Como agregar una funcionalidad nueva
1. Regla o constante en `dominio/` (si aplica).
2. Metodo en el puerto (si necesita datos o un servicio externo).
3. Caso de uso en `aplicacion/casosDeUso/<grupo>/casoDeUso<Nombre>.js`.
4. Implementar el metodo en el adaptador de salida.
5. Esquema de validacion, controlador y ruta.
6. Registrar todo en `contenedorDependencias.js` y en `aplicacion.js`.

## Errores del API
Formato: `{ "error": { "codigo", "mensaje", "detalles" } }`.
| Codigo HTTP | Codigo de error | Causa |
|---|---|---|
| 400 | `VALIDACION_FALLIDA` | Datos de entrada invalidos |
| 400 | `INTEGRIDAD_DE_DATOS` | Llave foranea, CHECK, nulo o longitud en MySQL |
| 404 | `NO_ENCONTRADO`, `RUTA_NO_ENCONTRADA` | Recurso o ruta inexistente |
| 409 | `CONFLICTO_DE_DATOS` | Duplicado o registro en uso |
| 409 | `REGLA_DE_NEGOCIO` | Operacion no permitida por el dominio |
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
