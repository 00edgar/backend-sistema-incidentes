# Uso de inteligencia artificial

## Tarea 2.4 - Consultas SQL analiticas y verificacion

Se utilizo asistencia de IA para implementar y revisar los archivos:

- `analitica/consultasIndicadores.sql`: se agregaron las siete consultas RF06 para MySQL 8, con variables opcionales `@fechaInicio`, `@fechaFin`, `@categoriaId` y `@prioridad`.
- `verificacion/verificarIndicadoresContraDatos.sql`: se agregaron comprobaciones de conteos, coherencia de estados y fechas, y suma de cantidades y porcentajes por categoria y prioridad.
- `seeds/datosCatalogos.sql`: se completaron las cinco categorias y diez usuarios sinteticos.
- `seeds/datosIncidentesHistoricos.sql`: se completaron ciento cincuenta incidentes historicos sinteticos con estados, prioridades y fechas coherentes.

## Decisiones tecnicas

- Se uso exclusivamente SQL para MySQL 8 y los nombres reales definidos en las migraciones.
- Los filtros opcionales se aplican cuando la variable correspondiente no es `NULL`.
- Los porcentajes se redondean a dos decimales con `ROUND` y las divisiones usan `NULLIF` para evitar division entre cero.
- La tasa de resolucion considera como resueltos los estados `Resuelto` y `Cerrado`.
- Las fechas de cierre se generaron posteriores o iguales a las fechas de creacion.
