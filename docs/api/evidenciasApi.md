# Evidencias de la API (Postman o Swagger)

Coleccion de Postman con todos los endpoints: [coleccionPostman.json](coleccionPostman.json) (variable `urlBase`, por defecto `http://localhost:3000/api`).

Endpoints del backend:
| Metodo | Ruta | Descripcion |
|---|---|---|
| GET | /api/salud | Verificacion del servidor |
| POST, GET | /api/incidentes | Registrar y listar incidentes |
| GET | /api/incidentes/:idIncidente | Detalle |
| PATCH | /api/incidentes/:idIncidente/estado | Cambiar estado |
| GET | /api/usuarios, /api/categorias | Catalogos |
| GET, POST | /api/articulos | Base de conocimiento |
| PUT | /api/articulos/:idArticulo | Editar articulo |
| PATCH | /api/articulos/:idArticulo/estado | Activar o desactivar |
| POST | /api/articulos/indexacion | Disparar Flujo 1 |
| POST | /api/incidentes/:idIncidente/asistencias | Pedir asistencia inteligente |
| GET | /api/incidentes/:idIncidente/asistencias | Historial de asistencias |
| POST | /api/respuestas/:idRespuestaAsistente/calificaciones | Calificar 1 a 5 |
| GET | /api/indicadores/total-por-periodo | Total de incidentes en el periodo |
| GET | /api/indicadores/por-categoria | Cantidad y porcentaje por categoria |
| GET | /api/indicadores/tendencia | Tendencia diaria o semanal |
| GET | /api/indicadores/tasa-resolucion | Total, resueltos y tasa |
| GET | /api/indicadores/tiempo-promedio-resolucion | Promedio de horas por categoria |
| GET | /api/indicadores/categoria-mas-recurrente | Categoria con mas incidentes |
| GET | /api/indicadores/por-prioridad | Cantidad y porcentaje por prioridad |

## Indicadores (RF06 y RF07)

Todos los indicadores aceptan estos parametros opcionales:

- `fechaInicio` y `fechaFin`: fechas `YYYY-MM-DD`; ambos limites son inclusivos.
- `categoriaId`: identificador entero positivo.
- `prioridad`: `Baja`, `Media`, `Alta` o `Critica` (tambien se acepta en minusculas).
- `agrupacion`: solo para tendencia; `dia` o `semana`. Si se omite, se agrupa por dia.

Ejemplo: `GET /api/indicadores/total-por-periodo?fechaInicio=2026-01-01&fechaFin=2026-01-31&categoriaId=2&prioridad=alta`

Respuestas de ejemplo:

```json
{ "totalIncidentes": 12 }
```

```json
[
  { "categoriaId": 2, "nombre": "Redes", "cantidad": 8, "porcentaje": 66.67 },
  { "categoriaId": 1, "nombre": "Equipos", "cantidad": 4, "porcentaje": 33.33 }
]
```

La tendencia diaria responde con `fecha` y `cantidad`; la semanal con `anioSemana`, `inicioSemana` y `cantidad`. La tasa de resolucion responde con `totalIncidentes`, `incidentesResueltos` y `tasaResolucion`. Los promedios por categoria incluyen `categoriaId`, `nombre`, `cantidad` y `promedioHoras`. Si un filtro no encuentra incidentes, se devuelven ceros o listas vacias con HTTP 200.

## Historial y calificacion de asistencia (RF08)

`GET /api/incidentes/:idIncidente/asistencias` devuelve las consultas de la mas reciente a la mas antigua. Cada consulta incluye una respuesta (o `null`), las fuentes con titulo, `similitud` entre 0 y 1 y `porcentajeSimilitud`, y una calificacion (o `null`).

```json
[
  {
    "id": 20,
    "idIncidente": 1,
    "pregunta": "Como restablezco la red?",
    "fecha": "2026-01-02T12:00:00.000Z",
    "estado": "Respondida",
    "respuesta": {
      "id": 30,
      "respuesta": "Reinicie el equipo de red.",
      "fecha": "2026-01-02T12:01:00.000Z",
      "fuentes": [
        {
          "id": 41,
          "idArticulo": 8,
          "tituloArticulo": "Restablecer router",
          "similitud": 0.87,
          "porcentajeSimilitud": 87
        }
      ],
      "calificacion": { "id": 51, "puntuacion": 5, "comentario": "Muy util" }
    }
  }
]
```

`POST /api/respuestas/:idRespuestaAsistente/calificaciones` recibe un entero JSON `puntuacion` entre 1 y 5 y un `comentario` opcional de hasta 500 caracteres:

```json
{ "puntuacion": 4, "comentario": "La respuesta fue util" }
```

Una calificacion nueva responde HTTP 201. La puntuacion invalida responde 400; una respuesta inexistente, 404; y una respuesta ya calificada, 409.

## Formato de errores

Todos los errores responden `{ "error": { "codigo", "mensaje", "detalles" } }`.

| Codigo HTTP | `codigo` | Cuando ocurre |
|---|---|---|
| 400 | `VALIDACION_FALLIDA` | Datos de entrada invalidos; `detalles` lista cada campo |
| 404 | `NO_ENCONTRADO` | El incidente, articulo o respuesta no existe |
| 409 | `REGLA_DE_NEGOCIO` | Transicion de estado no permitida; `detalles` indica las permitidas |
| 409 | `CONFLICTO_DE_DATOS` | La respuesta ya tiene calificacion |
| 502 | `SERVICIO_EXTERNO` | El flujo de n8n fallo, no respondio a tiempo o devolvio un formato inesperado |
| 503 | `BASE_DE_DATOS_NO_DISPONIBLE` | MySQL no responde |

Ejemplo de `PATCH /api/incidentes/1/estado` con `{ "estado": "Cerrado" }` sobre un incidente cerrado (409):

```json
{ "error": { "codigo": "REGLA_DE_NEGOCIO", "mensaje": "No se puede cambiar un incidente de Cerrado a Cerrado.", "detalles": { "estadoActual": "Cerrado", "transicionesPermitidas": [] } } }
```

## Incidentes

Estados: `Abierto`, `En progreso`, `Resuelto`, `Cerrado`. Transiciones permitidas: Abierto a En progreso; En progreso a Abierto o Resuelto; Resuelto a En progreso o Cerrado. Cerrado es final. Al pasar a Resuelto se registra `fechaCierre`; al reabrir se borra.

Filtros de `GET /api/incidentes`: `idCategoria`, `prioridad`, `estado`, `fechaDesde`, `fechaHasta` (`YYYY-MM-DD`).

## Asistencia

`POST /api/incidentes/:idIncidente/asistencias` con `{ "pregunta": "..." }` responde 201 con `estado` `Respondida` (incluye `respuesta.solucionSugerida`, `respuesta.pasos` y `fuentes`) o `Sin resultados` (sin respuesta ni fuentes). Solo se aceptan fuentes de articulos activos y verificados y se exigen al menos `LIMITE_MINIMO_FUENTES`.
