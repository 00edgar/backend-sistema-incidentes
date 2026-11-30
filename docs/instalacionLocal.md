# Instalacion local (sin contenedores)

> Responsable: Dev1 (historia 1.2). MySQL ya tiene comandos reales; Qdrant y n8n quedan pendientes de completar en la historia 1.2.

## Requisitos
- Node.js 20 o superior
- MySQL 8.0.16 o superior (servicio local); se probo con 8.0.46
- Qdrant (ejecutable local) y n8n (instalacion local)
- Proveedor de modelos configurable para embeddings y generacion

## MySQL 8
Los scripts viven en el repositorio `base-datos-sistema-incidentes` (`scripts/mysqlLocal`):

| Comando | Que hace |
|---|---|
| `npm run mysql:instalar` | Instala MySQL 8 (apt en Ubuntu, Debian y WSL2; Homebrew en macOS) |
| `npm run mysql:iniciar` | Arranca el servicio y espera a que responda |
| `npm run mysql:prepararBaseDatos` | Crea la base y el usuario definidos en `.env` (se puede repetir) |
| `npm run mysql:verificar` | Imprime `Cumple` si la conexion y la version son correctas |
| `npm run migrar` / `npm run migrar:estado` | Aplica o consulta las migraciones SQL |

En Windows sin WSL2: instalar MySQL Community Server 8.0 con el instalador oficial, crear la base y el usuario con `scripts/mysqlLocal/crearBaseDatosYUsuario.sql` (reemplazando los marcadores `__...__`) y usar `npm run migrar`.

## Pasos
1. MySQL: seguir la tabla anterior desde el repositorio de base de datos.
2. Qdrant: descargar el ejecutable y arrancarlo en el puerto 6333. (TODO: comandos)
3. n8n: instalar y arrancar en el puerto 5678. (TODO: comandos)
4. Copiar `.env.example` a `.env` y completar las variables `MYSQL_*` con los mismos valores del `.env` del repositorio de base de datos.
5. Backend: `npm install`.
6. Datos iniciales: `npm run sembrar` en el repositorio `base-datos-sistema-incidentes`.
7. Arrancar el backend: `npm run desarrollo` (http://localhost:3000). El frontend se arranca desde su propio repositorio.
8. Verificar: http://localhost:3000/api/salud responde `{"estado":"ok"}` y http://localhost:3000/api/salud/base-datos confirma MySQL.

## Puertos por defecto
| Servicio | Puerto |
|---|---|
| Backend | 3000 |
| Frontend | 5500 |
| MySQL | 3306 |
| Qdrant | 6333 |
| n8n | 5678 |
