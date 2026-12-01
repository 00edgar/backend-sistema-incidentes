# Flujos de n8n

Aqui se guardan los workflows exportados (JSON). El contrato de cada flujo esta en [contratosN8n.md](contratosN8n.md).

- `src/commands/n8n/flujos/flujoIndexacionArticulos.json` (Dev1, RF03)
- `src/commands/n8n/flujos/flujoBusquedaSemantica.json` (Dev1, RF04)
- `src/commands/n8n/flujos/flujoAsistenciaRag.json` (Dev3, RF04 y RF05)

La credencial de MySQL del flujo de indexacion se crea en n8n con `npm run infraestructura:importarCredenciales` a partir de `MYSQL_*`. El JSON solo guarda su nombre y su identificador (`mysqlIncidentes`).

Reglas: las credenciales del proveedor de modelos, MySQL y Qdrant se configuran en n8n a partir de variables de entorno; nunca se guardan en el JSON exportado.
