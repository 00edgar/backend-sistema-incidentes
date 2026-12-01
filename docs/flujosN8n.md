# Flujos de n8n

Aqui se guardan los workflows exportados (JSON). El contrato de cada flujo esta en [contratosN8n.md](contratosN8n.md).

- `src/commands/n8n/flujos/flujoIndexacionArticulos.json` (Dev1, RF03)
- `src/commands/n8n/flujos/flujoBusquedaSemantica.json` (Dev1, RF04)
- `src/commands/n8n/flujos/flujoAsistenciaRag.json` (Dev3, RF04 y RF05)

La credencial de MySQL del flujo de indexacion se crea en n8n con `npm run infraestructura:importarCredenciales` a partir de `MYSQL_*`. El JSON solo guarda su nombre y su identificador (`mysqlIncidentes`).

El flujo de asistencia llama al webhook de busqueda semantica, por lo que ambos deben estar publicados. Usa `N8N_URL_WEBHOOK_BUSQUEDA_SEMANTICA`, `N8N_TOKEN_SECRETO`, `N8N_TIMEOUT_MILISEGUNDOS`, `UMBRAL_SIMILITUD`, `LIMITE_MINIMO_FUENTES`, `LIMITE_MAXIMO_FUENTES`, `PROVEEDOR_MODELO_URL_BASE`, `PROVEEDOR_MODELO_API_KEY` y `PROVEEDOR_MODELO_NOMBRE_GENERACION`.

Reglas: las credenciales del proveedor de modelos, MySQL y Qdrant se configuran en n8n a partir de variables de entorno; nunca se guardan en el JSON exportado.
