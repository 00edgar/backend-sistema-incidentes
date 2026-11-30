import { PuertoRepositorioIncidentes } from '../../../../aplicacion/puertos/salida/puertoRepositorioIncidentes.js';
import { Incidente } from '../../../../dominio/entidades/incidente.js';
import { ESTADOS_INCIDENTE } from '../../../../dominio/constantes/estadosIncidente.js';
import { ConstructorCondicionesSql } from './constructorCondicionesSql.js';

const columnasIncidente =
  '"id", "titulo", "descripcion", "idCategoria", "prioridad", "estado", "fechaCreacion", "fechaCierre", "idUsuarioResponsable"';

const TAMANO_PAGINA_POR_DEFECTO = 20;
const TAMANO_PAGINA_MAXIMO = 100;

function normalizarPaginacion({ pagina, tamanoPagina }) {
  const paginaNormalizada = Math.max(1, Number.parseInt(pagina ?? 1, 10) || 1);
  const tamanoSolicitado = Number.parseInt(tamanoPagina ?? TAMANO_PAGINA_POR_DEFECTO, 10) || TAMANO_PAGINA_POR_DEFECTO;
  const tamanoNormalizado = Math.min(TAMANO_PAGINA_MAXIMO, Math.max(1, tamanoSolicitado));
  return { pagina: paginaNormalizada, tamanoPagina: tamanoNormalizado };
}

export class RepositorioIncidentesPostgreSQL extends PuertoRepositorioIncidentes {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async crear({ titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable }) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `INSERT INTO "Incidente" ("titulo", "descripcion", "idCategoria", "prioridad", "idUsuarioResponsable")
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${columnasIncidente}`,
      [titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable],
    );
    return new Incidente(rows[0]);
  }

  async listar(filtros = {}) {
    const condiciones = new ConstructorCondicionesSql()
      .agregar('"idCategoria" = ?', filtros.idCategoria)
      .agregar('"prioridad" = ?', filtros.prioridad)
      .agregar('"estado" = ?', filtros.estado)
      .agregar('"fechaCreacion" >= ?', filtros.fechaDesde)
      .agregar('"fechaCreacion" <= ?', filtros.fechaHasta);
    const clausulaWhere = condiciones.clausulaWhere();
    const { pagina, tamanoPagina } = normalizarPaginacion(filtros);
    const [resultadoTotal, resultadoPagina] = await Promise.all([
      this.clientePostgreSQL.consultar(`SELECT COUNT(*)::int AS "total" FROM "Incidente" ${clausulaWhere}`, condiciones.parametros),
      this.clientePostgreSQL.consultar(
        `SELECT ${columnasIncidente} FROM "Incidente" ${clausulaWhere}
         ORDER BY "fechaCreacion" DESC, "id" DESC
         LIMIT $${condiciones.parametros.length + 1} OFFSET $${condiciones.parametros.length + 2}`,
        [...condiciones.parametros, tamanoPagina, (pagina - 1) * tamanoPagina],
      ),
    ]);
    return {
      elementos: resultadoPagina.rows.map((fila) => new Incidente(fila)),
      total: resultadoTotal.rows[0].total,
      pagina,
      tamanoPagina,
    };
  }

  async obtenerPorId(idIncidente) {
    const { rows } = await this.clientePostgreSQL.consultar(`SELECT ${columnasIncidente} FROM "Incidente" WHERE "id" = $1`, [idIncidente]);
    return rows.length > 0 ? new Incidente(rows[0]) : null;
  }

  async actualizarEstado(idIncidente, nuevoEstado) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `UPDATE "Incidente"
       SET "estado" = $2::"EstadoIncidente",
           "fechaCierre" = CASE
             WHEN $2::"EstadoIncidente" IN ($3::"EstadoIncidente", $4::"EstadoIncidente")
               THEN GREATEST("fechaCreacion", COALESCE("fechaCierre", LOCALTIMESTAMP(3)))
             ELSE NULL
           END
       WHERE "id" = $1
       RETURNING ${columnasIncidente}`,
      [idIncidente, nuevoEstado, ESTADOS_INCIDENTE.RESUELTO, ESTADOS_INCIDENTE.CERRADO],
    );
    return rows.length > 0 ? new Incidente(rows[0]) : null;
  }
}
