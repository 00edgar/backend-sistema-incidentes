const COLUMNAS_INCIDENTE = 'id, titulo, descripcion, idCategoria, prioridad, estado, fechaCreacion, fechaCierre, idUsuarioResponsable';

function convertirIncidente(fila) {
  return {
    id: Number(fila.id),
    titulo: fila.titulo,
    descripcion: fila.descripcion,
    idCategoria: Number(fila.idCategoria),
    prioridad: fila.prioridad,
    estado: fila.estado,
    fechaCreacion: fila.fechaCreacion,
    fechaCierre: fila.fechaCierre,
    idUsuarioResponsable: Number(fila.idUsuarioResponsable),
  };
}

function construirFiltros(filtros = {}) {
  const condiciones = [];
  const parametros = [];
  if (filtros.idCategoria !== undefined) {
    condiciones.push('idCategoria = ?');
    parametros.push(filtros.idCategoria);
  }
  if (filtros.prioridad) {
    condiciones.push('prioridad = ?');
    parametros.push(filtros.prioridad);
  }
  if (filtros.estado) {
    condiciones.push('estado = ?');
    parametros.push(filtros.estado);
  }
  if (filtros.fechaDesde) {
    condiciones.push('fechaCreacion >= ?');
    parametros.push(filtros.fechaDesde);
  }
  if (filtros.fechaHasta) {
    condiciones.push('fechaCreacion < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(filtros.fechaHasta);
  }
  return { sql: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '', parametros };
}

export class RepositorioIncidentes {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async crear({ titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable }) {
    const { idInsertado } = await this.clienteMySql.ejecutar(
      `INSERT INTO incidentes (titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable)
       VALUES (?, ?, ?, ?, ?)`,
      [titulo, descripcion, idCategoria, prioridad, idUsuarioResponsable],
    );
    return this.obtenerPorId(idInsertado);
  }

  async listar(filtros) {
    const filtro = construirFiltros(filtros);
    const filas = await this.clienteMySql.consultar(
      `SELECT ${COLUMNAS_INCIDENTE} FROM incidentes ${filtro.sql} ORDER BY fechaCreacion DESC, id DESC`,
      filtro.parametros,
    );
    return filas.map(convertirIncidente);
  }

  async obtenerPorId(idIncidente) {
    const filas = await this.clienteMySql.consultar(
      `SELECT ${COLUMNAS_INCIDENTE} FROM incidentes WHERE id = ? LIMIT 1`,
      [idIncidente],
    );
    return filas.length ? convertirIncidente(filas[0]) : null;
  }

  async actualizarEstado(idIncidente, nuevoEstado, estadoEsperado) {
    const cierraIncidente = nuevoEstado === 'Resuelto' || nuevoEstado === 'Cerrado';
    const { filasAfectadas } = await this.clienteMySql.ejecutar(
      `UPDATE incidentes
       SET estado = ?,
           fechaCierre = CASE
             WHEN ? = 1 THEN COALESCE(fechaCierre, GREATEST(CURRENT_TIMESTAMP(3), fechaCreacion))
             ELSE NULL
           END
       WHERE id = ? AND estado = ?`,
      [nuevoEstado, cierraIncidente ? 1 : 0, idIncidente, estadoEsperado],
    );
    return filasAfectadas === 1 ? this.obtenerPorId(idIncidente) : null;
  }
}
