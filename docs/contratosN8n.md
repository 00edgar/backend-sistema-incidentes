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

## Flujo 2 - Asistencia RAG (Dev3, RF04 y RF05)
`POST N8N_URL_WEBHOOK_ASISTENTE_RAG`
```json
{ "idConsulta": 10, "idIncidente": 5, "descripcion": "texto", "umbralSimilitud": 0.6, "limiteResultados": 5 }
```
Respuesta exitosa:
```json
{
  "estado": "Respondida",
  "solucionSugerida": "texto",
  "pasos": ["paso 1", "paso 2"],
  "fuentes": [{ "idArticulo": 3, "titulo": "texto", "similitud": 0.82 }]
}
```
Sin fuentes relevantes: `{ "estado": "Sin resultados", "mensaje": "No hay informacion suficiente" }` (sin inventar soluciones).
Error del servicio (embeddings, proveedor): codigo HTTP 5xx o `{ "estado": "Error", "mensaje": "..." }`.

## Validaciones que hace el backend
- Descripcion vacia: no se llama a n8n.
- Cada `idArticulo` de las fuentes debe existir y estar activo y verificado.
- Se guarda la consulta como Pendiente y luego Respondida, Sin resultados o Error.
