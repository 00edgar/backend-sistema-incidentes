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
    // TODO: Devuelve un incidente o null.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIncidentesMySql.obtenerPorId');
  }

  async actualizarEstado(idIncidente, nuevoEstado) {
    // TODO: Cambia el estado y la fecha de cierre si corresponde.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIncidentesMySql.actualizarEstado');
  }
}
