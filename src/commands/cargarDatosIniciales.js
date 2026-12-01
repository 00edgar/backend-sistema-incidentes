/**
 * Carga en orden los scripts SQL de /seeds en MySQL usando mysql2 con multipleStatements.
 *
 * Responsable: Dev2 | Historia ClickUp: 1.7.2 | RF01, RF06
 *
 * Uso: npm run sembrar (lee MYSQL_* de .env; las migraciones deben estar aplicadas con npm run migrar)
 *
 * TODO: recorrer los archivos en este orden: datosCatalogos.sql, datosArticulosConocimiento.sql, datosIncidentesHistoricos.sql.
 * TODO: reutilizar abrirConexion de scripts/comun/configuracionConexion.js con multiplesSentencias: true y ejecutar cada archivo con conexion.query.
 * TODO: detenerse al primer error y mostrar que archivo fallo.
 */
console.log('Pendiente de implementar: ver historias 1.4.2, 1.7.1 y 1.7.2.');
