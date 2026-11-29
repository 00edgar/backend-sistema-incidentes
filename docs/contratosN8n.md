# Contratos backend <-> n8n

Reglas: el backend llama a n8n del lado servidor, con timeout y token (`N8N_TOKEN_SECRETO`). El frontend no llama a n8n.

El token viaja en la cabecera `x-token-secreto`. Los flujos que exponen webhook responden `401` si falta o no coincide con la variable `N8N_TOKEN_SECRETO` del entorno de n8n (si esa variable esta vacia rechazan todo).

## Coleccion de Qdrant
Coleccion `QDRANT_COLECCION` (por defecto `articulosConocimiento`), distancia `Cosine`, un punto por articulo con `id` igual al id del articulo en PostgreSQL. El payload que escribe el Flujo 1 y lee la busqueda es:
```json
{ "idArticulo": 3, "titulo": "[Hardware] Disco duro con ruidos y lectura lenta", "categoria": "Hardware", "problema": "texto", "solucion": "texto", "fecha": "2026-10-09T10:00:00.000Z" }
```

## Flujo 1 - Indexacion (Dev1, RF03)
`POST N8N_URL_WEBHOOK_INDEXACION` (`/webhook/indexacion-articulos`). El backend lo llama desde `POST /api/articulos/indexacion`.
```json
{ "modo": "indexarTodos | indexarSeleccionados | eliminarDelIndice", "idsArticulos": [1, 2], "coleccion": "articulosConocimiento" }
```
`idsArticulos` es obligatorio en `indexarSeleccionados` y `eliminarDelIndice` (enteros positivos, hasta 500) y se ignora en `indexarTodos`. `coleccion` es opcional (por defecto `QDRANT_COLECCION`); el backend no la envia, existe para pruebas con colecciones aparte.

Respuesta `200`:
```json
{ "indexados": 0, "actualizados": 0, "eliminados": 0 }
```
- `indexados`: articulos elegibles que no estaban en el indice. `actualizados`: elegibles que ya estaban y se reescribieron. `eliminados`: puntos que existian en el indice y se retiraron.
- n8n consulta `ArticuloConocimiento` en PostgreSQL. Solo los articulos con estado `Activo` y `verificado = true` se vectorizan; el punto usa el id del articulo como id (sin duplicados).
- Los articulos desactivados o no verificados se eliminan del indice. En `indexarSeleccionados` tambien se eliminan los ids que ya no existen en la base.
- Si la coleccion no existe se crea con distancia `Cosine` y la dimension del modelo de embeddings.

Errores: `400` (modo, ids o coleccion no validos), `401` (token), `502` con `{ "estado": "Error", "mensaje": "..." }` si falla PostgreSQL, el servicio de embeddings o Qdrant.

Respuesta del backend: `200` con los mismos conteos, `400` con detalles de validacion o `502` (`SERVICIO_EXTERNO`) si n8n no responde, tarda mas de `N8N_TIMEOUT_MILISEGUNDOS` o devuelve algo distinto al contrato.

## Flujo de busqueda semantica (Dev1, RF04)
`POST N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA` (`/webhook/busqueda-semantica`). Embebe la descripcion y busca los articulos mas parecidos en Qdrant. Lo usa el Flujo 2 como primer paso.
```json
{ "descripcion": "texto", "umbralSimilitud": 0.6, "limiteResultados": 5, "coleccion": "articulosConocimiento" }
```
Solo `descripcion` es obligatoria. Sin `umbralSimilitud` se usa `UMBRAL_SIMILITUD`; sin `limiteResultados` se usa `LIMITE_MAXIMO_FUENTES`; sin `coleccion` se usa `QDRANT_COLECCION`. `limiteResultados` debe estar entre `LIMITE_MINIMO_FUENTES` y `LIMITE_MAXIMO_FUENTES` (3 y 5 por defecto).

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
Ordenados de mayor a menor similitud. `suficientes` es `true` cuando hay al menos `LIMITE_MINIMO_FUENTES` resultados. Sin resultados por encima del umbral: `{ "estado": "Sin resultados", "total": 0, "resultados": [], "mensaje": "No hay informacion suficiente", ... }` (nunca se inventan fuentes).

Errores: `400` (descripcion vacia, umbral fuera de 0 a 1, limite fuera de rango o nombre de coleccion no valido), `401` (token), `502` con `{ "estado": "Error", "mensaje": "..." }` si falla el servicio de embeddings, Qdrant no responde o la coleccion no existe.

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
