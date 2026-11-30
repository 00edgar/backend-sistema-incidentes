import { PuertoRepositorioArticulos } from '../../../../aplicacion/puertos/salida/puertoRepositorioArticulos.js';
import { ArticuloConocimiento } from '../../../../dominio/entidades/articuloConocimiento.js';
import { ESTADOS_ARTICULO } from '../../../../dominio/constantes/estadosArticulo.js';
import { ConstructorCondicionesSql, escaparPatronLike } from './constructorCondicionesSql.js';

const columnasArticulo = '"id", "titulo", "problema", "sintomas", "causa", "solucion", "fecha", "estado", "verificado"';

const columnasEditables = ['titulo', 'problema', 'sintomas', 'causa', 'solucion', 'verificado'];

export class RepositorioArticulosPostgreSQL extends PuertoRepositorioArticulos {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async listar(filtros = {}) {
    const patronTexto = filtros.texto ? `%${escaparPatronLike(filtros.texto)}%` : null;
    const patronCategoria = filtros.categoria ? `[${escaparPatronLike(filtros.categoria)}] %` : null;
    const verificado = filtros.verificado === undefined || filtros.verificado === null ? null : filtros.verificado === true || filtros.verificado === 'true';
    const condiciones = new ConstructorCondicionesSql()
      .agregar('"estado" = ?', filtros.estado)
      .agregar('"verificado" = ?', verificado)
      .agregar('"titulo" LIKE ?', patronCategoria)
      .agregar(
        '("titulo" ILIKE ? OR "problema" ILIKE ? OR "sintomas" ILIKE ? OR "causa" ILIKE ? OR "solucion" ILIKE ?)',
        patronTexto,
      );
    const { rows } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasArticulo} FROM "ArticuloConocimiento" ${condiciones.clausulaWhere()} ORDER BY "fecha" DESC, "id" DESC`,
      condiciones.parametros,
    );
    return rows.map((fila) => new ArticuloConocimiento(fila));
  }

  async obtenerPorId(idArticulo) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasArticulo} FROM "ArticuloConocimiento" WHERE "id" = $1`,
      [idArticulo],
    );
    return rows.length > 0 ? new ArticuloConocimiento(rows[0]) : null;
  }

  async crear({ titulo, problema, sintomas, causa, solucion, verificado = false }) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `INSERT INTO "ArticuloConocimiento" ("titulo", "problema", "sintomas", "causa", "solucion", "verificado")
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${columnasArticulo}`,
      [titulo, problema, sintomas, causa, solucion, verificado],
    );
    return new ArticuloConocimiento(rows[0]);
  }

  async editar(idArticulo, datosArticulo) {
    const columnasPresentes = columnasEditables.filter((columna) => datosArticulo[columna] !== undefined);
    if (columnasPresentes.length === 0) return this.obtenerPorId(idArticulo);
    const asignaciones = columnasPresentes.map((columna, posicion) => `"${columna}" = $${posicion + 2}`).join(', ');
    const { rows } = await this.clientePostgreSQL.consultar(
      `UPDATE "ArticuloConocimiento" SET ${asignaciones} WHERE "id" = $1 RETURNING ${columnasArticulo}`,
      [idArticulo, ...columnasPresentes.map((columna) => datosArticulo[columna])],
    );
    return rows.length > 0 ? new ArticuloConocimiento(rows[0]) : null;
  }

  async cambiarEstado(idArticulo, nuevoEstado) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `UPDATE "ArticuloConocimiento" SET "estado" = $2::"EstadoArticulo" WHERE "id" = $1 RETURNING ${columnasArticulo}`,
      [idArticulo, nuevoEstado],
    );
    return rows.length > 0 ? new ArticuloConocimiento(rows[0]) : null;
  }

  async obtenerElegiblesComoFuente(idsArticulos) {
    if (!Array.isArray(idsArticulos) || idsArticulos.length === 0) return [];
    const { rows } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasArticulo} FROM "ArticuloConocimiento"
       WHERE "id" = ANY($1::int[]) AND "estado" = $2::"EstadoArticulo" AND "verificado" = TRUE
       ORDER BY "id"`,
      [idsArticulos, ESTADOS_ARTICULO.ACTIVO],
    );
    return rows.map((fila) => new ArticuloConocimiento(fila));
  }
}
