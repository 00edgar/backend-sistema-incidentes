# Articulos de conocimiento

25 articulos ficticios en `src/database/seeds/datosArticulosConocimiento.sql`, tabla `articulos_conocimiento`.

## Contenido
| Categoria | Articulos | Ids |
|---|---|---|
| Software | 5 | 1 a 5 |
| Hardware | 5 | 6 a 10 |
| Conectividad | 5 | 11 a 15 |
| Aplicaciones | 5 | 16 a 20 |
| Servicios informáticos | 5 | 21 a 25 |

La tabla no tiene columna de categoria: va como prefijo del titulo, por ejemplo `[Hardware] Monitor con parpadeo intermitente`.

Campos: titulo, problema, sintomas, causa, solucion, fecha, estado (`Activo` o `Inactivo`) y verificado (`0` o `1`).

## Estados
| Estado | Verificado | Cantidad | Uso |
|---|---|---|---|
| Activo | 1 | 17 | Fuentes validas para el asistente |
| Activo | 0 | 4 | Excluidos por no estar verificados |
| Inactivo | 0 | 2 | Excluidos por estar inactivos |
| Inactivo | 1 | 2 | Excluidos por estar inactivos |

Solo los articulos activos y verificados se indexan como fuentes.

## Uso
```bash
npm run migrar
npm run articulos:cargar
npm run articulos:verificar
```
- La carga se puede repetir: actualiza por `id`.
- La verificacion imprime `Cumple` o `No cumple` por regla y termina con codigo 1 si alguna falla.
