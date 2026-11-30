/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioCalificaciones con MySQL (mysql2).
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 */

import { PuertoRepositorioCalificaciones } from '../../../../aplicacion/puertos/salida/puertoRepositorioCalificaciones.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioCalificacionesMySql extends PuertoRepositorioCalificaciones {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async crear(datosCalificacion) {
    // TODO: Guarda la calificacion.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioCalificacionesMySql.crear');
  }

  async obtenerPorRespuesta(idRespuestaAsistente) {
    // TODO: Devuelve la calificacion o null.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioCalificacionesMySql.obtenerPorRespuesta');
  }
}
