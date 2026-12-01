# base-datos-sistema-incidentes

Migraciones SQL, datos iniciales, consultas analiticas y verificaciones del sistema inteligente de analisis de incidentes (MySQL 8 local, sin contenedores).

## Estructura
```
migraciones/    001 a 004: tablas, llaves, indices y restricciones CHECK (SQL versionado)
seeds/          datosCatalogos.sql, datosArticulosConocimiento.sql (listo), datosIncidentesHistoricos.sql
analitica/      consultasIndicadores.sql (los 7 indicadores, SQL real)
verificacion/   verificarArticulosConocimiento.sql, verificarIntegridadDatos.sql, verificarIndicadoresContraDatos.sql
scripts/        migrar.js, ejecutarScriptSql.js, cargarDatosIniciales.js, migraciones/ (ejecutor), comun/ (conexion), mysqlLocal/ (instalacion y arranque)
pruebas/        pruebas del ejecutor y de las restricciones contra MySQL real (node:test)
docs/           datosArticulosConocimiento.md, diagramaEntidadRelacion.md, instalacionLocal.md
```

## Uso
1. `npm install`.
2. Copiar `.env.example` a `.env` y completar `MYSQL_*`.
3. `npm run mysql:instalar` y `npm run mysql:iniciar` (o instalar MySQL 8 por su cuenta).
4. `npm run mysql:prepararBaseDatos` crea la base y el usuario del proyecto.
5. `npm run mysql:verificar` debe imprimir `Cumple`.
6. `npm run migrar` aplica las migraciones; `npm run migrar:estado` muestra cuales estan aplicadas, pendientes o modificadas.
7. `npm run articulos:cargar` y `npm run articulos:verificar` cargan y validan los 25 articulos.
8. `npm run sembrar` carga todos los datos iniciales (pendiente de programar, historia 1.7.2).
9. `npm run probar` ejecuta las pruebas contra MySQL real (se omiten con aviso si MySQL no responde).

## Reglas de migraciones
- Nombre `NNN_nombreEnCamelCase.sql`, numeracion consecutiva y sin repetidos.
- Una migracion aplicada no se edita: se agrega una nueva. El ejecutor guarda un checksum SHA-256 en `registro_migraciones` y se detiene si cambia.
- MySQL no puede revertir sentencias DDL dentro de una transaccion, por eso cada migracion usa `CREATE TABLE IF NOT EXISTS` y se puede repetir sin riesgo si fallo a la mitad. Solo se registra como aplicada cuando termina bien.
- Un bloqueo de MySQL (`GET_LOCK`) evita que dos ejecuciones corran a la vez.

Datos iniciales: 25 articulos listos. Catalogos (5 categorias y 10 usuarios) e incidentes historicos (150) pendientes en las historias 1.7.1 y 1.7.2.
Cada archivo indica su responsable y su historia de ClickUp. Normas en `docs/convencionesNombres.md` y `docs/flujoGit.md`.
