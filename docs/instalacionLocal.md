# Instalacion local de MySQL (sin contenedores)

Version probada: MySQL 8.0.46 en Ubuntu 24.04. Se requiere 8.0.16 o superior porque desde esa version MySQL aplica las restricciones CHECK.

## Linux, Ubuntu, Debian y WSL2
```bash
npm install
cp .env.example .env
npm run mysql:instalar
npm run mysql:iniciar
npm run mysql:prepararBaseDatos
npm run mysql:verificar
npm run migrar
```
- Editar `.env` antes de preparar la base: definir una clave propia en `MYSQL_CLAVE` (sin comillas simples ni diagonales invertidas).
- `mysql:prepararBaseDatos` entra como administrador con `sudo mysql` (o directamente si ya eres root), crea la base `MYSQL_BASE_DATOS` y el usuario `MYSQL_USUARIO`, y le da permisos tambien sobre las bases temporales `<base>_prueba_*` que usan las pruebas.
- En WSL2 el servicio no arranca solo: ejecutar `npm run mysql:iniciar` al abrir Ubuntu.

## macOS
`npm run mysql:instalar` usa Homebrew (`mysql@8.0`) y `npm run mysql:iniciar` arranca el servicio. Para preparar la base, definir en `.env`: `COMANDO_ADMINISTRADOR_MYSQL="mysql -uroot"` si el usuario root no tiene clave.

## Windows sin WSL2
1. Instalar MySQL Community Server 8.0 con el instalador oficial (MySQL Installer) y anotar la clave de root.
2. Abrir MySQL Shell o el cliente `mysql` como root y ejecutar el contenido de `scripts/mysqlLocal/crearBaseDatosYUsuario.sql` reemplazando los marcadores: `__BASE_DATOS__` (por ejemplo `incidentes`), `__USUARIO__`, `__CLAVE__` y `__PATRON_BASES_DE_PRUEBA__` (por ejemplo `incidentes\\_prueba\\_%`).
3. En PowerShell: `npm install`, `npm run mysql:verificar` y `npm run migrar`.

Los scripts `.sh` solo se probaron en Linux; en Windows la ruta recomendada es WSL2.

## Puertos por defecto
| Servicio | Puerto |
|---|---|
| MySQL | 3306 |
| Backend | 3000 |
| Frontend | 5500 |
| Qdrant | 6333 |
| n8n | 5678 |

Qdrant y n8n se instalan segun la guia `docs/instalacionLocal.md` del repositorio backend (historia 1.2, pendiente).

## Problemas frecuentes
| Sintoma | Causa y solucion |
|---|---|
| `Access denied for user` | La clave de `.env` no coincide con la del usuario. Corregir `.env` y repetir `npm run mysql:prepararBaseDatos`. |
| `ECONNREFUSED` | MySQL no esta corriendo. Ejecutar `npm run mysql:iniciar`. |
| `Unknown database` | Falta preparar la base: `npm run mysql:prepararBaseDatos`. |
| `La migracion ... ya estaba aplicada y su contenido cambio` | Se edito una migracion ya aplicada. Restaurar el archivo y crear una migracion nueva. |
| Pruebas omitidas con aviso `MySQL no disponible` | El usuario del `.env` no puede conectarse o no tiene permiso sobre `<base>_prueba_*`. Repetir `npm run mysql:prepararBaseDatos`. |
