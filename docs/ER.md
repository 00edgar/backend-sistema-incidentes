# Diagrama Entidad-Relación (ER)

> Responsable: Dev2 | Historia ClickUp: 1.5.1 | RF01-RF08

Este documento describe el modelo entidad-relación completo del sistema inteligente de análisis de incidentes tecnológicos, alineado con las migraciones SQL del repositorio base-datos-sistema-incidentes y PostgreSQL.

## 1. Diagrama ER (Mermaid)

```mermaid
erDiagram
    Usuario {
        int id PK "AUTOINCREMENT"
        string nombre "NOT NULL"
        string correo UK "UNIQUE, NOT NULL"
        string area "NOT NULL, IDX"
    }

    Categoria {
        int id PK "AUTOINCREMENT"
        string nombre UK "UNIQUE, NOT NULL"
        string descripcion "NULL"
    }

    Incidente {
        int id PK "AUTOINCREMENT"
        string titulo "NOT NULL"
        string descripcion "NOT NULL"
        int idCategoria FK "NOT NULL, IDX"
        EstadoIncidente estado "NOT NULL, DEFAULT Abierto, IDX"
        PrioridadIncidente prioridad "NOT NULL, IDX"
        datetime fechaCreacion "NOT NULL, DEFAULT now(), IDX"
        datetime fechaCierre "NULL, CHECK >= fechaCreacion, IDX"
        int idUsuarioResponsable FK "NOT NULL, IDX"
    }

    ArticuloConocimiento {
        int id PK "AUTOINCREMENT"
        string titulo UK "UNIQUE, NOT NULL"
        string problema "NOT NULL"
        string sintomas "NOT NULL"
        string causa "NOT NULL"
        string solucion "NOT NULL"
        datetime fecha "NOT NULL, DEFAULT now(), IDX"
        EstadoArticulo estado "NOT NULL, DEFAULT Activo, IDX"
        boolean verificado "NOT NULL, DEFAULT false, IDX"
    }

    ConsultaIA {
        int id PK "AUTOINCREMENT"
        int idIncidente FK "NOT NULL, IDX"
        string pregunta "NOT NULL"
        datetime fecha "NOT NULL, DEFAULT now(), IDX"
        EstadoConsultaIA estado "NOT NULL, DEFAULT Pendiente, IDX"
    }

    RespuestaIA {
        int id PK "AUTOINCREMENT"
        int idConsulta FK "NOT NULL, IDX"
        string respuesta "NOT NULL"
        datetime fecha "NOT NULL, DEFAULT now(), IDX"
    }

    FuenteRespuesta {
        int id PK "AUTOINCREMENT"
        int idRespuesta FK "NOT NULL, UK(idRespuesta,idArticulo), IDX"
        int idArticulo FK "NOT NULL, UK(idRespuesta,idArticulo), IDX"
        float similitud "NOT NULL, CHECK 0.0..1.0"
    }

    Calificacion {
        int id PK "AUTOINCREMENT"
        int idRespuesta FK "UNIQUE, NOT NULL"
        int puntuacion "NOT NULL, CHECK 1..5"
        string comentario "NULL"
    }

    Usuario ||--o{ Incidente : "es responsable de (1:N)"
    Categoria ||--o{ Incidente : "clasifica (1:N)"
    Incidente ||--o{ ConsultaIA : "origina (1:N)"
    ConsultaIA ||--o{ RespuestaIA : "genera (1:N)"
    RespuestaIA ||--o{ FuenteRespuesta : "cita (1:N)"
    ArticuloConocimiento ||--o{ FuenteRespuesta : "respalda (1:N)"
    RespuestaIA ||--o| Calificacion : "recibe (1:0..1)"
```

## 2. Relaciones, cardinalidades e integridad referencial

| Entidad padre (1) | Entidad hija (N / 0..1) | Cardinalidad | Llave foránea | `onDelete` | `onUpdate` | Regla de negocio asociada |
|---|---|---|---|---|---|---|
| `Usuario` | `Incidente` | `1 : N` | `Incidente.idUsuarioResponsable -> Usuario.id` | `RESTRICT` | `CASCADE` | No se puede eliminar un usuario con incidentes asignados para preservar la trazabilidad histórica. |
| `Categoria` | `Incidente` | `1 : N` | `Incidente.idCategoria -> Categoria.id` | `RESTRICT` | `CASCADE` | No se puede eliminar una categoría que tenga incidentes asociados (RF01, RF06). |
| `Incidente` | `ConsultaIA` | `1 : N` | `ConsultaIA.idIncidente -> Incidente.id` | `CASCADE` | `CASCADE` | Las consultas de asistencia pertenecen al ciclo de vida del incidente (RF05, RF08). |
| `ConsultaIA` | `RespuestaIA` | `1 : N` | `RespuestaIA.idConsulta -> ConsultaIA.id` | `CASCADE` | `CASCADE` | Cada respuesta generada depende directamente de una consulta registrada (RF05). |
| `RespuestaIA` | `FuenteRespuesta` | `1 : N` | `FuenteRespuesta.idRespuesta -> RespuestaIA.id` | `CASCADE` | `CASCADE` | Si se elimina una respuesta, se eliminan sus referencias de fuentes citadas. |
| `ArticuloConocimiento` | `FuenteRespuesta` | `1 : N` | `FuenteRespuesta.idArticulo -> ArticuloConocimiento.id` | `RESTRICT` | `CASCADE` | Los artículos citados no se borran físicamente; se desactivan (`estado = Inactivo`) para conservar el historial (RF02, RF08). |
| `RespuestaIA` | `Calificacion` | `1 : 0..1` | `Calificacion.idRespuesta -> RespuestaIA.id` | `CASCADE` | `CASCADE` | Cada respuesta del asistente puede recibir a lo sumo una calificación de utilidad (1 a 5) (RF08). |

## 3. Tipos enumerados (PostgreSQL `ENUM`)

| Enum | Nombre lógico | Valores mapeados en PostgreSQL | Uso |
|---|---|---|---|
| `EstadoIncidente` | `ABIERTO`, `EN_PROGRESO`, `RESUELTO`, `CERRADO` | `'Abierto'`, `'En progreso'`, `'Resuelto'`, `'Cerrado'` | Ciclo de vida del incidente (RF01, RF06). |
| `PrioridadIncidente` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` | `'Baja'`, `'Media'`, `'Alta'`, `'Critica'` | Severidad e indicadores por prioridad (RF01, RF07). |
| `EstadoArticulo` | `ACTIVO`, `INACTIVO` | `'Activo'`, `'Inactivo'` | Elegibilidad como fuente RAG e indexación en Qdrant (RF02, RF03). |
| `EstadoConsultaIA` | `PENDIENTE`, `RESPONDIDA`, `SIN_RESULTADOS`, `ERROR` | `'Pendiente'`, `'Respondida'`, `'Sin resultados'`, `'Error'` | Trazabilidad del flujo inteligente RAG (RF05, RF08). |

## 4. Llaves únicas, restricciones `CHECK` e índices

### Llaves únicas (`UNIQUE`)
- `Usuario.correo`: evita cuentas duplicadas por correo electrónico.
- `Categoria.nombre`: evita categorías duplicadas en el catálogo.
- `ArticuloConocimiento.titulo`: evita artículos duplicados con el mismo título.
- `FuenteRespuesta(idRespuesta, idArticulo)`: impide citar el mismo artículo más de una vez en una misma respuesta.
- `Calificacion.idRespuesta`: garantiza una única calificación por respuesta de IA (relación `1:0..1`).

### Restricciones `CHECK` (definidas en la migración SQL)
- `Incidente`:
  - `"fechaCierre" IS NULL OR "fechaCierre" >= "fechaCreacion"`
  - `length(btrim("titulo")) > 0` y `length(btrim("descripcion")) > 0`
- `FuenteRespuesta`:
  - `"similitud" >= 0.0 AND "similitud" <= 1.0`
- `Calificacion`:
  - `"puntuacion" >= 1 AND "puntuacion" <= 5`
- Campos de texto obligatorios no vacíos (`btrim(...) > 0`) en `Usuario`, `Categoria`, `ArticuloConocimiento`, `ConsultaIA` y `RespuestaIA`.

### Índices principales (`@@index`)
- `Usuario`: `(area)`.
- `Incidente`: `(idCategoria)`, `(idUsuarioResponsable)`, `(estado)`, `(prioridad)`, `(fechaCreacion)`, `(fechaCierre)`, compuesto `(idCategoria, estado, fechaCreacion)` y compuesto `(prioridad, fechaCreacion)` para optimizar listados (RF01) y consultas analíticas (RF06, RF07).
- `ArticuloConocimiento`: compuesto `(estado, verificado)` para filtrar artículos elegibles como fuente (RF02, RF03, RF04) y `(fecha)`.
- `ConsultaIA`: `(idIncidente)`, `(estado)` y compuesto `(idIncidente, fecha)` para el historial de asistencias (RF08).
- `RespuestaIA`: `(idConsulta)` y `(fecha)`.
- `FuenteRespuesta`: `(idRespuesta)` y `(idArticulo)`.
