# backend-sistema-incidentes

API REST (Node.js + Express + MySQL) del sistema de analisis de incidentes tecnologicos. Incluye la base de datos (migraciones, datos iniciales, verificaciones y consultas analiticas), los comandos de infraestructura local y los flujos de n8n.

## Estructura
```
src/index.js        arranque del servidor
src/config/         variables de entorno
src/models/         constantes, errores y reglas
src/database/       cliente MySQL, migraciones, seeds, verificacion y analitica
src/repositories/   SQL parametrizado por tema
src/services/       un servicio por tema y clientes de n8n
src/factories/      armado de repositorios, servicios, rutas por tema, aplicacion y servidor
src/utils/          validador, esquemas y manejador de errores
src/commands/       scripts de npm: migrar, MySQL local, Qdrant, n8n (con sus flujos) y busqueda semantica
tests/              pruebas con la misma estructura de src (node:test)
docs/               arquitectura, convenciones, decisiones, contratos n8n y base de datos
.env.example        variables de entorno de ejemplo
```

## Puesta en marcha
1. `npm ci` y copiar `.env.example` a `.env`.
2. `npm run mysql:instalar`, `npm run mysql:iniciar`, `npm run mysql:prepararBaseDatos` y `npm run migrar` (ver `docs/instalacionLocal.md`).
3. `npm run infraestructura:instalar`, `npm run infraestructura:iniciar` y `npm run infraestructura:verificar` para Qdrant y n8n.
4. `npm run sembrar` carga categorias, usuarios, 25 articulos y 150 incidentes (se puede repetir sin duplicar); `npm run datos:verificar` comprueba su integridad.
5. Con n8n y Qdrant en marcha: `npm run infraestructura:importarCredenciales`, `npm run infraestructura:importarFlujos`, reiniciar con `npm run infraestructura:detener` y `npm run infraestructura:iniciar`, y publicar los articulos con `POST /api/articulos/indexacion` (`{"modo":"indexarTodos"}`). Sin un modelo real, usar `npm run proveedorModeloLocal:iniciar`.
6. `npm run desarrollo` y abrir http://localhost:3000/api/salud (sin base de datos) y http://localhost:3000/api/salud/base-datos (verifica MySQL; responde 503 si no esta disponible).

Los endpoints estan descritos en `docs/api/evidenciasApi.md` y en la coleccion `docs/api/coleccionPostman.json`. El mapa de archivos por responsable esta en `docs/mapaArchivosPorTarea.md`.

## Pruebas
`npm run probar`. Las pruebas que necesitan MySQL, Qdrant o n8n se omiten con aviso si el servicio no responde.

## Acceso a datos
- `src/database/clienteMySql.js` crea un pool de `mysql2` con `consultar`, `ejecutar`, `ejecutarEnTransaccion`, `verificarConexion` y `cerrar`. Todas las sentencias usan parametros (`?`).
- `src/database/traductorErroresMySql.js` traduce los errores de MySQL: duplicado y registro en uso responden `409`, violaciones de integridad responden `400` y la base no disponible responde `503`.
- El servidor cierra el pool al recibir `SIGINT` o `SIGTERM`.

## Normas
- Convenciones: `docs/convenciones.md`. Arquitectura: `docs/arquitectura.md`. Decisiones: `docs/decisionesTecnicas.md`.
- Credenciales solo en variables de entorno.
