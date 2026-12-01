# Contratos backend <-> n8n

Reglas: el backend llama a n8n del lado servidor, con timeout y token (`N8N_TOKEN_SECRETO`). El frontend no llama a n8n.

## Flujo 1 - Indexacion (Dev1, RF03)
`POST N8N_URL_WEBHOOK_INDEXACION` (`/webhook/indexacion-articulos`). El backend lo llama desde `POST /api/articulos/indexacion`.
```json
{ "modo": "indexarTodos | indexarSeleccionados | eliminarDelIndice", "idsArticulos": [1, 2], "coleccion": "articulosConocimiento" }
```
`idsArticulos` es obligatorio en `indexarSeleccionados` y `eliminarDelIndice` (enteros positivos, hasta 500) y se ignora en `indexarTodos`. `coleccion` es opcional (por defecto `QDRANT_COLECCION`); el backend no la envia.

Respuesta `200`:
```json
{ "indexados": 0, "actualizados": 0, "eliminados": 0 }
```
- `indexados`: elegibles que no estaban en el indice. `actualizados`: elegibles que ya estaban. `eliminados`: puntos retirados.
- Solo los articulos de `articulos_conocimiento` con estado `Activo` y `verificado = 1` se vectorizan; el punto usa el id del articulo.
- Los desactivados o no verificados se eliminan del indice. En `indexarSeleccionados` tambien los ids que ya no existen.
- Si la coleccion no existe se crea con distancia `Cosine` y la dimension del modelo.

Errores: `400` (modo, ids o coleccion no validos), `401` (token), `502` con `{ "estado": "Error", "mensaje": "..." }` si falla MySQL, el servicio de embeddings o Qdrant.

Respuesta del backend: `200` con los mismos conteos, `400` con detalles de validacion o `502` (`SERVICIO_EXTERNO`) si n8n no responde, excede `N8N_TIMEOUT_MILISEGUNDOS` o devuelve algo distinto al contrato.

## Flujo de busqueda semantica (Dev1, RF04)
`POST N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA` (`/webhook/busqueda-semantica`). Embebe la descripcion y busca los articulos mas parecidos en Qdrant. Lo usa el Flujo 2 como primer paso.
```json
{ "descripcion": "texto", "umbralSimilitud": 0.6, "limiteResultados": 5, "coleccion": "articulosConocimiento" }
```
Solo `descripcion` es obligatoria. Sin `umbralSimilitud` se usa `UMBRAL_SIMILITUD`; sin `limiteResultados`, `LIMITE_MAXIMO_FUENTES`; sin `coleccion`, `QDRANT_COLECCION`. `limiteResultados` va entre `LIMITE_MINIMO_FUENTES` y `LIMITE_MAXIMO_FUENTES` (3 y 5).

Respuesta `200` con resultados:
```json
{
  "estado": "Con resultados",
  "umbralSimilitud": 0.6,
  "limiteResultados": 5,
  "total": 3,
  "suficientes": true,
  "resultados": [
    { "idArticulo": 8, "titulo": "texto", "categoria": "Hardware", "similitud": 0.82, "problema": "texto", "solucion": "texto", "fecha": "2026-10-09T10:00:00.000Z" }
  ]
}
```
Orden de mayor a menor similitud. `suficientes` es `true` con al menos `LIMITE_MINIMO_FUENTES` resultados. Si nada supera el umbral: `{ "estado": "Sin resultados", "total": 0, "resultados": [], "mensaje": "No hay informacion suficiente", ... }`.

Errores: `400` (descripcion vacia, umbral fuera de 0 a 1, limite fuera de rango, coleccion no valida), `401` (token), `502` con `{ "estado": "Error", "mensaje": "..." }` si falla el servicio de embeddings, Qdrant no responde o la coleccion no existe.

## Flujo 2 - Asistencia RAG (Dev3, RF04 y RF05)
`POST N8N_URL_WEBHOOK_ASISTENTE_RAG` (`/webhook/asistencia-rag`). Cabecera `x-token-secreto`.
```json
{ "idConsulta": 10, "idIncidente": 5, "descripcion": "texto", "umbralSimilitud": 0.6, "limiteResultados": 5, "coleccion": "articulosConocimiento" }
```
Obligatorios: `idConsulta`, `idIncidente` (enteros positivos) y `descripcion` (hasta 4000 caracteres). Sin `umbralSimilitud` se usa `UMBRAL_SIMILITUD`; sin `limiteResultados`, `LIMITE_MAXIMO_FUENTES`; sin `coleccion`, `QDRANT_COLECCION`. `limiteResultados` va entre `LIMITE_MINIMO_FUENTES` y `LIMITE_MAXIMO_FUENTES`.

Pasos: valida la solicitud, consulta la busqueda semantica, y solo con al menos `LIMITE_MINIMO_FUENTES` articulos arma el contexto y llama al modelo de generacion (`PROVEEDOR_MODELO_URL_BASE/v1/chat/completions`, modelo `PROVEEDOR_MODELO_NOMBRE_GENERACION`). La respuesta del modelo debe ser un objeto con `solucionSugerida` y al menos un paso en `pasos`.

Respuesta `200` exitosa:
```json
{
  "estado": "Respondida",
  "solucionSugerida": "texto",
  "pasos": ["paso 1", "paso 2"],
  "fuentes": [{ "idArticulo": 3, "titulo": "texto", "similitud": 0.82 }]
}
```
`fuentes` son los articulos entregados al modelo, de mayor a menor similitud (de 3 a 5).

Respuesta `200` sin fuentes suficientes, sin llamar al modelo: `{ "estado": "Sin resultados", "mensaje": "No hay informacion suficiente" }`.

Errores:
- `400` con `{ "estado": "Error", "mensaje": "Solicitud invalida", "errores": [{ "campo": "idConsulta", "mensaje": "texto" }] }`.
- `401` si falta el token o es incorrecto.
- `502` con `{ "estado": "Error", "mensaje": "..." }` si la busqueda, la base vectorial, los embeddings o el modelo no responden, o si el modelo devuelve una salida sin el formato esperado. El mensaje no incluye direcciones ni credenciales.

## Validaciones que hace el backend
- Descripcion vacia: no se llama a n8n.
- Cada `idArticulo` de las fuentes debe existir y estar activo y verificado.
- Se guarda la consulta como Pendiente y luego Respondida, Sin resultados o Error.
