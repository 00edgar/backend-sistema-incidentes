# Indexacion de articulos en Qdrant (historia 2.1, RF03)

Flujo de n8n `n8n/flujos/flujoIndexacionArticulos.json` (webhook `POST /webhook/indexacion-articulos`). Lee los articulos de PostgreSQL, genera sus embeddings y los guarda en Qdrant. El contrato esta en `docs/contratosN8n.md`.

## Como funciona
1. Valida el token (`x-token-secreto`), el modo, los ids y el nombre de la coleccion.
2. Consulta `ArticuloConocimiento` en PostgreSQL con una consulta parametrizada y una sola fila de resultado, para que una base caida se reporte como error y no como "sin articulos".
3. Separa los articulos elegibles (`Activo` y verificado) de los que hay que retirar del indice.
4. Pregunta a Qdrant cuales de esos ids ya existen. Con eso calcula `indexados`, `actualizados` y `eliminados` reales.
5. Pide los embeddings en un solo lote a `PROVEEDOR_IA_URL_BASE/v1/embeddings` con el modelo `PROVEEDOR_IA_MODELO_EMBEDDINGS`. El texto de cada articulo es titulo, problema, sintomas, causa y solucion separados por saltos de linea, el mismo que usa la calibracion del umbral (`docs/busquedaSemantica.md`).
6. Crea la coleccion si no existe (distancia coseno, dimension del modelo) y hace `upsert` con `wait=true`. El id del punto es el id del articulo, por eso reejecutar actualiza y no duplica.
7. Elimina del indice los puntos de articulos desactivados, no verificados o inexistentes.

## Modos
| Modo | Que hace |
|---|---|
| `indexarTodos` | Indexa todos los elegibles y retira los no elegibles |
| `indexarSeleccionados` | Lo mismo, solo para los ids indicados (los ids que ya no existen en la base se retiran) |
| `eliminarDelIndice` | Retira del indice los ids indicados, sin consultar la base. Es idempotente |

## Credencial de PostgreSQL
El nodo de PostgreSQL necesita una credencial de n8n. No se guarda en el JSON del flujo: `npm run infraestructura:importarCredenciales` (que tambien ejecuta `npm run infraestructura:importarFlujos`) la arma desde `DATABASE_URL` y la importa cifrada en n8n con el identificador `postgresIncidentes`. Despues de importar hay que reiniciar n8n.

## Uso desde el backend
`POST /api/articulos/indexacion` con `{ "modo": "indexarTodos" }` o `{ "modo": "indexarSeleccionados", "idsArticulos": [7, 8] }`. Responde `200` con los tres conteos. El frontend y el backend nunca hablan con Qdrant: solo con n8n.

## Pruebas
- `npm run probar` ejecuta las pruebas unitarias del flujo (validaciones, clasificacion, conteos, errores, ausencia de credenciales), del caso de uso, del cliente de n8n y de la ruta HTTP.
- Con PostgreSQL, Qdrant, n8n y el proveedor de embeddings arriba corre tambien `pruebas/integracion/pruebaIndexacionArticulos.integracion.test.js`. Usa la coleccion `pruebasIndexacionArticulos` (que borra al terminar) y un articulo temporal con id 900001 que inserta y elimina; no toca la coleccion real ni los 25 articulos de ejemplo. Si falta algun servicio, esas pruebas se omiten y el motivo aparece en el resultado.
- `probar` usa `--test-concurrency=1` porque las pruebas de integracion comparten la base de datos y Qdrant.

## Limites
- La indexacion es sincronica: el backend espera hasta `N8N_TIMEOUT_MILISEGUNDOS`. Con el proveedor local de pruebas, 25 articulos tardan pocos segundos; con un modelo real y miles de articulos habria que dividir por lotes.
- Una coleccion creada con otra dimension de embeddings responde `502` con la indicacion de revisar la dimension: hay que borrarla y reindexar.
- La categoria del payload sale del prefijo `[Categoria]` del titulo porque el modelo de datos no tiene esa columna.
