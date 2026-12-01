# Documento de pruebas funcionales

> Responsables: Dev3 (pruebas 1 a 5, historia 3.5) y Dev1 (pruebas 6 a 10, historia 3.6). Adjuntar evidencia (captura o respuesta de la API) en cada prueba.

| N.o | Prueba | Responsable | Resultado esperado | Resultado obtenido | Evidencia | Estado |
|---|---|---|---|---|---|---|
| 1 | Incidente de conectividad a internet con soluciones relevantes via RAG | Dev3 | Respuesta con fuentes y similitudes | Respondida con 3 fuentes: Sin internet y direccion IP 169.254 (33,92 %), Equipo lento (15,36 %) y un tercer articulo (13,05 %) | POST /api/incidentes/3/asistencias | Cumple |
| 2 | Error de ejecucion en una aplicacion; verificar articulos recuperados | Dev3 | Articulos relevantes y activos | Respondida con 5 fuentes activas y verificadas; el articulo 2 (28,42 %) encabeza la lista | POST /api/incidentes/2/asistencias | Cumple |
| 3 | Incidente sin informacion suficiente | Dev3 | Estado Sin resultados, sin inventar | Con UMBRAL_SIMILITUD 0,5 responde Sin resultados y no guarda respuesta. Con 0,13 y el proveedor local de embeddings devuelve fuentes de baja similitud para una pregunta ajena | POST /api/incidentes/2/asistencias | Cumple con umbral 0,5. Con el proveedor local el umbral no separa preguntas ajenas; recalibrar con el modelo real |
| 4 | Incidentes de una categoria coinciden con la base relacional | Dev3 | Mismas cifras que SQL | Software 38, Conectividad 34, Aplicaciones 31, Hardware 25, Servicios Informaticos 22: igual que SELECT idCategoria, COUNT(*) FROM incidentes | GET /api/indicadores/por-categoria y consulta SQL | Cumple |
| 5 | Evolucion semanal verificada con SQL | Dev3 | Dashboard = consulta SQL | Semana mas cargada del 27 de julio con 12 incidentes y la del 22 de junio con 10: igual que la consulta por YEARWEEK | GET /api/indicadores/tendencia?agrupacion=semana y consulta SQL | Cumple |
| 6 | Desactivar un articulo; no vuelve a usarse como fuente | Dev1 | Articulo fuera del indice y de las fuentes | | | |
| 7 | Descripcion vacia | Dev1 | No se ejecuta el flujo inteligente | | | |
| 8 | Simular fallo del servicio de embeddings | Dev1 | Estado Error con mensaje controlado | | | |
| 9 | Consultar el historial de asistencias de un incidente | Dev1 | Historial con fuentes | | | |
| 10 | Calificar una respuesta y verificar persistencia | Dev1 | Calificacion guardada en la base | | | |
