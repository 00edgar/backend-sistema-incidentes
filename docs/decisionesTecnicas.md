# Decisiones tecnicas

| Id | Decision | Motivo |
|---|---|---|
| D01 | Tres repositorios: backend, frontend y base de datos | Trabajo en paralelo sin conflictos entre capas |
| D02 | Arquitectura hexagonal en el backend | El dominio y los casos de uso no dependen de Express, MySQL ni n8n |
| D03 | MySQL 8 con `mysql2` y SQL parametrizado, sin ORM | Control total del SQL y de las restricciones CHECK, que exigen 8.0.16 o superior |
| D04 | Migraciones SQL versionadas en el repositorio de base de datos, con checksum | Cambios de esquema reproducibles y auditables |
| D05 | n8n orquesta la indexacion y el asistente RAG | El backend no conoce el proveedor de modelos ni Qdrant |
| D06 | Solo n8n habla con Qdrant y con el proveedor de modelos | El frontend y el backend quedan aislados de esos servicios |
| D07 | Qdrant con similitud coseno y umbral configurable (`UMBRAL_SIMILITUD`) | El umbral se recalibra segun el modelo de embeddings sin cambiar codigo |
| D08 | Solo los articulos activos y verificados son fuentes | Evita respuestas basadas en contenido no confiable |
| D09 | Sin resultados sobre el umbral se responde "No hay informacion suficiente" | Nunca se inventan fuentes |
| D10 | MySQL, Qdrant y n8n corren locales, sin contenedores | Requisito del proyecto |
| D11 | Proveedor de modelos configurable por variables de entorno | Cambiar de proveedor no requiere tocar el codigo |
| D12 | La categoria del articulo va como prefijo del titulo | El modelo de datos no tiene columna de categoria para articulos |
| D13 | Errores del API con formato unico y codigos HTTP definidos | El frontend maneja todos los errores de la misma forma |
| D14 | Nombres en espanol camelCase, sin comentarios, commits convencionales en espanol | Codigo uniforme y legible por todo el equipo |
| D15 | Una rama por historia y Pull Request con revision cruzada | Trazabilidad y calidad antes de integrar a `develop` |
