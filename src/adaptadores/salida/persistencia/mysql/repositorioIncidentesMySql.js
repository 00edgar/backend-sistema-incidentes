/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioIncidentes con MySQL (mysql2).
 *
 * Responsable: Dev3 | Historia ClickUp: 1.9 | RF01
 */

import { PuertoRepositorioIncidentes } from '../../../../aplicacion/puertos/salida/puertoRepositorioIncidentes.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioIncidentesMySql extends PuertoRepositorioIncidentes {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async crear(datosIncidente) {
    // TODO: Guarda un incidente nuevo y lo devuelve.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIncidentesMySql.crear');
  }

  async listar(filtros) {
    // TODO: Lista incidentes con filtros (categoria, prioridad, estado, fechas).
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIncidentesMySql.listar');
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
    // TODO: Cambia el estado y la fecha de cierre si corresponde.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIncidentesMySql.actualizarEstado');
  }
}
