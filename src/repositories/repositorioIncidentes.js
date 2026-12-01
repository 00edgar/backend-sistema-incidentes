import { ErrorNoImplementado } from '../models/errores.js';

export class RepositorioIncidentes {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async crear(datosIncidente) {
    throw new ErrorNoImplementado('RepositorioIncidentes.crear');
  }

  async listar(filtros) {
    throw new ErrorNoImplementado('RepositorioIncidentes.listar');
  }

  async obtenerPorId(idIncidente) {
    const filas = await this.clienteMySql.consultar(
      `SELECT id, titulo, descripcion, idCategoria, prioridad, estado, fechaCreacion, fechaCierre, idUsuarioResponsable
       FROM incidentes
       WHERE id = ?
       LIMIT 1`,
      [idIncidente],
    );
    if (!filas.length) return null;

    const incidente = filas[0];
    return {
      id: Number(incidente.id),
      titulo: incidente.titulo,
      descripcion: incidente.descripcion,
      idCategoria: Number(incidente.idCategoria),
      prioridad: incidente.prioridad,
      estado: incidente.estado,
      fechaCreacion: incidente.fechaCreacion,
      fechaCierre: incidente.fechaCierre,
      idUsuarioResponsable: Number(incidente.idUsuarioResponsable),
    };
  }

  async actualizarEstado(idIncidente, nuevoEstado) {
    throw new ErrorNoImplementado('RepositorioIncidentes.actualizarEstado');
  }
}
