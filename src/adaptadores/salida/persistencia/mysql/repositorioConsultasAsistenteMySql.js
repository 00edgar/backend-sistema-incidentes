/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioConsultasAsistente con MySQL (mysql2).
 *
 * Responsable: Dev3 | Historia ClickUp: 2.7.3 (escritura) y 2.6.1 (historial, Dev2) | RF05, RF08
 */

import { PuertoRepositorioConsultasAsistente } from '../../../../aplicacion/puertos/salida/puertoRepositorioConsultasAsistente.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioConsultasAsistenteMySql extends PuertoRepositorioConsultasAsistente {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async crearPendiente(datosConsulta) {
    // TODO: Guarda la consulta con estado Pendiente.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioConsultasAsistenteMySql.crearPendiente');
  }

  async registrarRespuesta(datosRespuesta) {
    // TODO: Guarda respuesta y fuentes y fija el estado final.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioConsultasAsistenteMySql.registrarRespuesta');
  }

  async actualizarEstado(idConsulta, nuevoEstado) {
    // TODO: Cambia el estado de la consulta.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioConsultasAsistenteMySql.actualizarEstado');
  }

  async listarPorIncidente(idIncidente) {
    // TODO: Historial con respuestas y fuentes.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioConsultasAsistenteMySql.listarPorIncidente');
  }
}
