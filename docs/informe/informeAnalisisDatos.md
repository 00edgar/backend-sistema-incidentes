# Informe de analisis de datos

Base analizada: 150 incidentes historicos (junio a noviembre de 2026), 5 categorias y 10 responsables. Las cifras salen de los endpoints `/api/indicadores/*` y coinciden con `src/database/analitica/consultasIndicadores.sql`.

## 1. Indicadores calculados
| Indicador | Valor / tabla | Consulta SQL |
|---|---|---|
| 1. Total de incidentes y distribucion por periodo | 150 en total. Por mes: jun 30, jul 25, ago 27, sep 26, oct 28, nov 14 (hasta el 26) | Consulta 1 y 3 |
| 2. Incidentes por categoria (frecuencia y %) | Software 38 (25,33 %), Conectividad 34 (22,67 %), Aplicaciones 31 (20,67 %), Hardware 25 (16,67 %), Servicios Informaticos 22 (14,67 %) | Consulta 2 |
| 3. Tendencia temporal | 26 semanas con datos; maximo 12 incidentes (semana del 27 de julio), minimo 1 | Consulta 3 |
| 4. Tasa de resolucion | 95 de 150 resueltos o cerrados: 63,33 % | Consulta 4 |
| 5. Tiempo promedio de resolucion por categoria | Servicios Informaticos 57,82 h, Hardware 57,42 h, Conectividad 41,24 h, Software 37,67 h, Aplicaciones 27,21 h | Consulta 5 |
| 6. Categoria mas recurrente | Software: 38 incidentes (25,33 %) | Consulta 6 |
| 7. Incidentes por prioridad | Media 60 (40 %), Baja 48 (32 %), Alta 29 (19,33 %), Critica 13 (8,67 %) | Consulta 7 |

## 2. Interpretacion
La carga se concentra en Software y Conectividad, que juntas suman 72 de 150 incidentes (48 %). La demanda es estable entre junio y octubre (25 a 30 incidentes por mes); noviembre aparece con 14 porque el corte es el dia 26.

Dos de cada tres incidentes terminan resueltos o cerrados, pero 55 siguen abiertos o en progreso. Las categorias que mas tardan en cerrarse, Servicios Informaticos y Hardware (cerca de 57 horas), no son las mas frecuentes: su demora no se explica por el volumen. Los datos no permiten determinar la causa; hace falta revisar esos casos.

La prioridad Critica es poco frecuente (13 casos), mientras que Media y Baja reunen el 72 %.

## 3. Conclusiones respaldadas por evidencia (minimo 3)
1. Software y Conectividad concentran el 48 % de los incidentes (38 y 34 de 150, indicador 2). Reforzar la base de conocimiento en estas dos categorias cubre casi la mitad de la demanda.
2. Aplicaciones se resuelve en 27,21 h en promedio, menos de la mitad que Servicios Informaticos (57,82 h) y Hardware (57,42 h) (indicador 5). Esas dos categorias son las candidatas a revisar sus procesos de atencion.
3. La tasa de resolucion es del 63,33 % (95 de 150, indicador 4): quedan 55 incidentes sin cerrar, de los cuales 14 son de prioridad Alta o Critica y deben atenderse primero.
