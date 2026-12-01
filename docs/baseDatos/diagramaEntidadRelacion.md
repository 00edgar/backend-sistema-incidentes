# Diagrama entidad-relacion

Modelo de las 8 entidades, tal como lo crean las migraciones `001` a `004` en MySQL 8 (InnoDB, utf8mb4).

Version final exportada: [SVG](diagramas/diagramaEntidadRelacion.svg) y [PNG](diagramas/diagramaEntidadRelacion.png). Fuente: `docs/diagramas/diagramaEntidadRelacion.mmd` (debe coincidir con el bloque de abajo).

```mermaid
erDiagram
  usuarios ||--o{ incidentes : "es responsable de"
  categorias ||--o{ incidentes : "clasifica"
  incidentes ||--o{ consultas_asistente : "origina"
  consultas_asistente ||--o{ respuestas_asistente : "recibe"
  respuestas_asistente ||--o{ fuentes_respuesta : "cita"
  articulos_conocimiento ||--o{ fuentes_respuesta : "es fuente"
  respuestas_asistente ||--o{ calificaciones : "es calificada con"

  usuarios {
    int id PK
    varchar nombre
    varchar correo UK
    varchar area
  }
  categorias {
    int id PK
    varchar nombre UK
    varchar descripcion
  }
  incidentes {
    int id PK
    varchar titulo
    text descripcion
    int idCategoria FK
    enum prioridad "Baja, Media, Alta, Critica"
    enum estado "Abierto, En progreso, Resuelto, Cerrado"
    datetime fechaCreacion
    datetime fechaCierre
    int idUsuarioResponsable FK
  }
  articulos_conocimiento {
    int id PK
    varchar titulo
    text problema
    text sintomas
    text causa
    text solucion
    datetime fecha
    enum estado "Activo, Inactivo"
    tinyint verificado
  }
  consultas_asistente {
    int id PK
    int idIncidente FK
    text pregunta
    datetime fecha
    enum estado "Pendiente, Respondida, Sin resultados, Error"
  }
  respuestas_asistente {
    int id PK
    int idConsulta FK
    text respuesta
    datetime fecha
  }
  fuentes_respuesta {
    int id PK
    int idRespuesta FK
    int idArticulo FK
    double similitud
  }
  calificaciones {
    int id PK
    int idRespuesta FK
    tinyint puntuacion
    varchar comentario
  }
```

## Restricciones
| Regla | Tabla | Mecanismo |
|---|---|---|
| Correo y nombre de categoria unicos | usuarios, categorias | UNIQUE |
| Textos obligatorios no vacios | todas las tablas con texto | CHECK con CHAR_LENGTH(TRIM(...)) > 0 |
| Fecha de cierre posterior o igual a la de creacion | incidentes | CHECK |
| Puntuacion de 1 a 5 | calificaciones | CHECK |
| Similitud de 0 a 1 | fuentes_respuesta | CHECK |
| Un articulo no se repite como fuente de la misma respuesta | fuentes_respuesta | UNIQUE (idRespuesta, idArticulo) |
| No se borra una categoria, un usuario o un articulo en uso | incidentes, fuentes_respuesta | FOREIGN KEY ... ON DELETE RESTRICT |
| Al borrar un incidente se borra su historial del asistente | consultas, respuestas, fuentes y calificaciones | FOREIGN KEY ... ON DELETE CASCADE |
| Estados y prioridades solo con los valores del catalogo | incidentes, articulos_conocimiento, consultas_asistente | ENUM |

La tabla `registro_migraciones` pertenece al ejecutor de migraciones y no forma parte del modelo de negocio.
