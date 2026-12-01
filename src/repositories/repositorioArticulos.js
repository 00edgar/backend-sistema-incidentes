const COLUMNAS_ARTICULO = 'id, titulo, problema, sintomas, causa, solucion, fecha, estado, verificado';

function convertirArticulo(fila) {
  return {
    id: Number(fila.id),
    titulo: fila.titulo,
    problema: fila.problema,
    sintomas: fila.sintomas,
    causa: fila.causa,
    solucion: fila.solucion,
    fecha: fila.fecha,
    estado: fila.estado,
    verificado: Number(fila.verificado) === 1,
  };
}

function construirFiltros(filtros = {}) {
  const condiciones = [];
  const parametros = [];
  if (filtros.estado) {
    condiciones.push('estado = ?');
    parametros.push(filtros.estado);
  }
  if (filtros.verificado !== undefined) {
    condiciones.push('verificado = ?');
    parametros.push(filtros.verificado ? 1 : 0);
  }
  if (filtros.texto) {
    condiciones.push('(titulo LIKE ? OR problema LIKE ?)');
    const patron = `%${filtros.texto.replace(/[\\%_]/g, '\\$&')}%`;
    parametros.push(patron, patron);
  }
  return { sql: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '', parametros };
}

export class RepositorioArticulos {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar(filtros) {
    const filtro = construirFiltros(filtros);
    const filas = await this.clienteMySql.consultar(
      `SELECT ${COLUMNAS_ARTICULO} FROM articulos_conocimiento ${filtro.sql} ORDER BY fecha DESC, id DESC`,
      filtro.parametros,
    );
    return filas.map(convertirArticulo);
  }

  async obtenerPorId(idArticulo) {
    const filas = await this.clienteMySql.consultar(
      `SELECT ${COLUMNAS_ARTICULO} FROM articulos_conocimiento WHERE id = ? LIMIT 1`,
      [idArticulo],
    );
    return filas.length ? convertirArticulo(filas[0]) : null;
  }

  async crear({ titulo, problema, sintomas, causa, solucion, estado, verificado }) {
    const { idInsertado } = await this.clienteMySql.ejecutar(
      `INSERT INTO articulos_conocimiento (titulo, problema, sintomas, causa, solucion, estado, verificado)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [titulo, problema, sintomas, causa, solucion, estado, verificado ? 1 : 0],
    );
    return this.obtenerPorId(idInsertado);
  }

  async editar(idArticulo, { titulo, problema, sintomas, causa, solucion, verificado }) {
    await this.clienteMySql.ejecutar(
      `UPDATE articulos_conocimiento
       SET titulo = ?, problema = ?, sintomas = ?, causa = ?, solucion = ?, verificado = ?
       WHERE id = ?`,
      [titulo, problema, sintomas, causa, solucion, verificado ? 1 : 0, idArticulo],
    );
    return this.obtenerPorId(idArticulo);
  }

  async cambiarEstado(idArticulo, nuevoEstado) {
    await this.clienteMySql.ejecutar('UPDATE articulos_conocimiento SET estado = ? WHERE id = ?', [nuevoEstado, idArticulo]);
    return this.obtenerPorId(idArticulo);
  }

  async obtenerElegiblesComoFuente(idsArticulos) {
    if (!idsArticulos.length) return [];
    const marcadores = idsArticulos.map(() => '?').join(', ');
    const filas = await this.clienteMySql.consultar(
      `SELECT ${COLUMNAS_ARTICULO}
       FROM articulos_conocimiento
       WHERE id IN (${marcadores}) AND estado = 'Activo' AND verificado = 1`,
      idsArticulos,
    );
    return filas.map(convertirArticulo);
  }
}
