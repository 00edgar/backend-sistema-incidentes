# Busqueda semantica con umbral configurable (2.2, RF04)

Flujo `src/commands/n8n/flujos/flujoBusquedaSemantica.json`, webhook `POST /webhook/busqueda-semantica`. Recibe la descripcion de un incidente, genera su embedding y devuelve de 3 a 5 articulos parecidos con similitud y metadatos. Contrato en `docs/contratosN8n.md`. La coleccion la llena el flujo de indexacion (`docs/indexacionArticulos.md`).

## Pasos del flujo
1. Valida token (`x-token-secreto`), descripcion, umbral, limite y coleccion.
2. Pide el embedding a `PROVEEDOR_MODELO_URL_BASE/v1/embeddings` con `PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS`.
3. Busca en Qdrant con distancia coseno, `limit` y `score_threshold`.
4. Responde `idArticulo`, `titulo`, `categoria`, `similitud`, `problema`, `solucion` y `fecha`, de mayor a menor similitud. Si nada supera el umbral responde `Sin resultados`.

## Variables de entorno
| Variable | Uso | Defecto |
|---|---|---|
| `UMBRAL_SIMILITUD` | Similitud minima (0 a 1) | 0.6 |
| `LIMITE_MINIMO_FUENTES` | Minimo para `suficientes: true` y limite inferior de `limiteResultados` | 3 |
| `LIMITE_MAXIMO_FUENTES` | Maximo de resultados y valor por defecto de `limiteResultados` | 5 |
| `QDRANT_COLECCION` | Coleccion consultada | `articulosConocimiento` |
| `N8N_TOKEN_SECRETO` | Token exigido a quien llama | sin valor (rechaza todo) |

n8n lee las variables al arrancar: tras cambiarlas, `npm run infraestructura:detener && npm run infraestructura:iniciar`. Una solicitud puede sobrescribir el umbral con `umbralSimilitud`.

## Justificacion del umbral
Se usaron 17 consultas relevantes (una por articulo elegible) y 4 sin relacion, en `src/commands/busquedaSemantica/consultasEjemploBusqueda.json`, contra los 17 articulos activos y verificados indexados en la coleccion `pruebasBusquedaSemantica`.

| Grupo | Resultado |
|---|---|
| 17 relevantes | El articulo esperado salio 1.o en las 17. Similitud: minimo 0.149, maximo 0.637 |
| 4 sin relacion | Mejor similitud entre 0.040 y 0.102 |
| Punto medio | **0.13** |

| Consulta | Articulo | Similitud |
|---|---|---|
| Mi cuenta de usuario quedo bloqueada por intentos fallidos de contrasena | 21 | 0.637 |
| La impresora se atasca y saca las hojas arrugadas | 7 | 0.366 |
| El wifi de la oficina se corta cada pocos minutos | 12 | 0.149 |
| Receta de pastel de chocolate con fresas | ninguno | 0.102 |
| Resultado del partido de futbol de ayer | ninguno | 0.040 |

Con 0.13 las 17 relevantes devuelven su articulo y las 4 sin relacion devuelven `Sin resultados`.

### Alcance
Los numeros se midieron con el proveedor local de embeddings (`npm run proveedorModeloLocal:iniciar`), que compara palabras y fragmentos de palabras. No entiende sinonimos y sus similitudes son bajas. **0.13 no sirve para un modelo de embeddings real.** El valor por defecto 0.6 queda para ese caso y debe recalibrarse.

## Recalibrar con otro proveedor
1. Configurar `PROVEEDOR_MODELO_*` en `.env` y arrancar los servicios.
2. Cargar los articulos de ejemplo (repositorio de base de datos) y publicar los flujos: `npm run infraestructura:importarFlujos`, reiniciar n8n.
3. `npm run busquedaSemantica:indexarPrueba`: indexa los articulos elegibles en `pruebasBusquedaSemantica` con el flujo de indexacion; nunca escribe en `QDRANT_COLECCION`.
4. `npm run busquedaSemantica:calibrar`: imprime la similitud de cada consulta y el umbral sugerido. Si los grupos se traslapan lo indica.
5. Fijar el valor en `UMBRAL_SIMILITUD` y reiniciar n8n.

## Limites
- Una descripcion sin palabras utiles para el proveedor local responde `502`.
- Cambiar de modelo con otra dimension exige borrar la coleccion y reindexar.
