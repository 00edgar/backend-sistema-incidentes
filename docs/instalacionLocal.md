# Instalacion local (sin contenedores)

MySQL, Qdrant y n8n corren directamente en el equipo.

## Requisitos
- Node.js 22.22 o superior (n8n 2.35 lo exige).
- `bash`, `curl` y `tar`. En Windows usar WSL2.
- Para instalar n8n: `python3`, `make` y `g++` (Ubuntu: `sudo apt-get install -y build-essential python3`).
- MySQL 8.0.16 o superior (lo instala el repositorio `base-datos-sistema-incidentes`).

## Puertos
| Servicio | Puerto | Variable |
|---|---|---|
| Backend | 3000 | `PUERTO_BACKEND` |
| Frontend | 5500 | `ORIGEN_PERMITIDO_FRONTEND` |
| MySQL | 3306 | `MYSQL_PUERTO` |
| Qdrant | 6333 (HTTP), 6334 (gRPC) | `QDRANT_URL`, `QDRANT_PUERTO_GRPC` |
| n8n | 5678 | `N8N_URL_BASE` |

Si se cambia un puerto en `.env`, los scripts lo respetan.

## Pasos
1. MySQL, en `base-datos-sistema-incidentes`:
   ```bash
   npm ci
   cp .env.example .env
   npm run mysql:instalar
   npm run mysql:iniciar
   npm run mysql:prepararBaseDatos
   npm run migrar
   ```
   Definir `MYSQL_CLAVE` en `.env` antes de preparar la base.
2. Qdrant y n8n, en este repositorio:
   ```bash
   npm ci
   cp .env.example .env
   npm run infraestructura:instalar
   npm run infraestructura:iniciar
   npm run infraestructura:verificar
   ```
   Copiar a este `.env` los mismos valores `MYSQL_*` del otro repositorio y cambiar `N8N_TOKEN_SECRETO`.
3. Backend: `npm run desarrollo` y abrir http://localhost:3000/api/salud.

## Comandos
| Comando | Que hace |
|---|---|
| `npm run infraestructura:instalar` | Descarga Qdrant 1.12.4 e instala n8n 2.35.7 en `.herramientasLocales/` |
| `npm run infraestructura:iniciar` | Arranca Qdrant y n8n en segundo plano y espera a que respondan |
| `npm run infraestructura:detener` | Detiene Qdrant y n8n |
| `npm run infraestructura:verificar` | Muestra `Cumple` o `No cumple` para MySQL, Qdrant y n8n |
| `npm run infraestructura:importarCredenciales` | Crea en n8n la credencial de MySQL a partir de `MYSQL_*` |
| `npm run infraestructura:importarFlujos` | Importa y publica los flujos de `n8n/flujos/`; reiniciar n8n despues |
| `npm run proveedorModeloLocal:iniciar` | Servicio local de embeddings en el puerto 8081 |
| `npm run proveedorModelo:probarEmbedding` | Valida el proveedor de embeddings configurado |
| `npm run busquedaSemantica:indexarPrueba` | Indexa los articulos elegibles en la coleccion `pruebasBusquedaSemantica` |
| `npm run busquedaSemantica:calibrar` | Mide similitudes con consultas de ejemplo y sugiere `UMBRAL_SIMILITUD` |

Registros en `.herramientasLocales/registros/`. Datos de Qdrant y n8n en `.herramientasLocales/datos/`. La carpeta no se versiona.

## Variables de `.env`
| Grupo | Variables |
|---|---|
| Backend | `PUERTO_BACKEND`, `ORIGEN_PERMITIDO_FRONTEND` |
| MySQL | `MYSQL_HOST`, `MYSQL_PUERTO`, `MYSQL_USUARIO`, `MYSQL_CLAVE`, `MYSQL_BASE_DATOS`, `MYSQL_CONEXIONES_MAXIMAS`, `MYSQL_TIMEOUT_CONEXION_MILISEGUNDOS`, `MYSQL_TIMEOUT_CONSULTA_MILISEGUNDOS` |
| n8n | `N8N_URL_BASE`, `N8N_URL_WEBHOOK_ASISTENTE_RAG`, `N8N_URL_WEBHOOK_INDEXACION`, `N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA`, `N8N_TOKEN_SECRETO`, `N8N_TIMEOUT_MILISEGUNDOS` |
| Asistente | `UMBRAL_SIMILITUD`, `LIMITE_MINIMO_FUENTES`, `LIMITE_MAXIMO_FUENTES` |
| Qdrant | `QDRANT_URL`, `QDRANT_PUERTO_GRPC`, `QDRANT_COLECCION` |
| Proveedor de modelos | `PROVEEDOR_MODELO_URL_BASE`, `PROVEEDOR_MODELO_API_KEY`, `PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS`, `PROVEEDOR_MODELO_NOMBRE_GENERACION` |

Las credenciales solo van en `.env`, que no se versiona.

## Problemas frecuentes
| Sintoma | Solucion |
|---|---|
| `Access denied for user` | La clave de `.env` no coincide con la del usuario. Corregirla y repetir `npm run mysql:prepararBaseDatos`. |
| Qdrant o n8n no responden | Revisar `.herramientasLocales/registros/qdrant.log` y `n8n.log`, y que el puerto este libre. |
| Falla la instalacion de n8n | Instalar `build-essential` y `python3`. |
| n8n pide otra version de Node | Usar Node 22.22 o superior. |
