# Indexacion de articulos en Qdrant (2.1, RF03)

Flujo `src/commands/n8n/flujos/flujoIndexacionArticulos.json`, webhook `POST /webhook/indexacion-articulos`. Lee los articulos de MySQL, genera sus embeddings y los guarda en Qdrant. Contrato en `docs/contratosN8n.md`.

## Pasos del flujo
1. Valida token (`x-token-secreto`), modo, ids y nombre de coleccion.
2. Consulta `articulos_conocimiento` con una consulta parametrizada.
3. Separa los elegibles (`Activo` y verificado) de los que se retiran del indice.
4. Pregunta a Qdrant que ids ya existen y calcula `indexados`, `actualizados` y `eliminados`.
5. Pide los embeddings en un lote a `PROVEEDOR_MODELO_URL_BASE/v1/embeddings` con `PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS`. El texto es titulo, problema, sintomas, causa y solucion.
6. Crea la coleccion si no existe (distancia coseno) y hace `upsert`. El id del punto es el id del articulo: reejecutar actualiza y no duplica.
7. Elimina los puntos de articulos desactivados, no verificados o inexistentes.

## Modos
| Modo | Efecto |
|---|---|
| `indexarTodos` | Indexa los elegibles y retira los demas |
| `indexarSeleccionados` | Igual, solo para los ids indicados |
| `eliminarDelIndice` | Retira los ids indicados sin consultar la base |

## Puesta en marcha
```bash
npm run proveedorModelo:probarEmbedding
npm run infraestructura:importarFlujos
npm run infraestructura:detener && npm run infraestructura:iniciar
curl -X POST http://localhost:3000/api/articulos/indexacion -H "content-type: application/json" -d '{"modo":"indexarTodos"}'
```
`importarFlujos` crea antes la credencial de MySQL en n8n a partir de `MYSQL_*`; el JSON del flujo solo guarda su nombre.

Sin un proveedor de modelos real, usar el local: `npm run proveedorModeloLocal:iniciar` (puerto 8081) con `PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS=embeddings-lexicos-local`.

## Limites
- La indexacion es sincronica: el backend espera hasta `N8N_TIMEOUT_MILISEGUNDOS`.
- Una coleccion creada con otra dimension de embeddings responde `502`: hay que borrarla y reindexar.
- La categoria del payload sale del prefijo `[Categoria]` del titulo.
