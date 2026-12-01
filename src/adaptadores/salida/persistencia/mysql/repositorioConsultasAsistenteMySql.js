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
    const filas = await this.clienteMySql.consultar(
      `SELECT
         consulta.id AS consultaId,
         consulta.idIncidente,
         consulta.pregunta,
         consulta.fecha AS fechaConsulta,
         consulta.estado,
         respuesta.id AS respuestaId,
         respuesta.respuesta,
         respuesta.fecha AS fechaRespuesta,
         fuente.id AS fuenteId,
         fuente.idArticulo,
         articulo.titulo AS tituloArticulo,
         fuente.similitud,
         calificacion.id AS calificacionId,
         calificacion.puntuacion,
         calificacion.comentario
       FROM consultas_asistente AS consulta
       LEFT JOIN respuestas_asistente AS respuesta ON respuesta.idConsulta = consulta.id
       LEFT JOIN fuentes_respuesta AS fuente ON fuente.idRespuesta = respuesta.id
       LEFT JOIN articulos_conocimiento AS articulo ON articulo.id = fuente.idArticulo
       LEFT JOIN calificaciones AS calificacion ON calificacion.idRespuesta = respuesta.id
       WHERE consulta.idIncidente = ?
       ORDER BY consulta.fecha DESC, consulta.id DESC, respuesta.fecha DESC, respuesta.id DESC, fuente.id ASC`,
      [idIncidente],
    );

    const consultasPorId = new Map();
    for (const fila of filas) {
      if (!consultasPorId.has(fila.consultaId)) {
        consultasPorId.set(fila.consultaId, {
          id: Number(fila.consultaId),
          idIncidente: Number(fila.idIncidente),
          pregunta: fila.pregunta,
          fecha: fila.fechaConsulta,
          estado: fila.estado,
          respuesta: null,
        });
      }

      if (fila.respuestaId === null || fila.respuestaId === undefined) continue;

      const consulta = consultasPorId.get(fila.consultaId);
      if (!consulta.respuesta) {
        consulta.respuesta = {
          id: Number(fila.respuestaId),
          respuesta: fila.respuesta,
          fecha: fila.fechaRespuesta,
          fuentes: [],
          calificacion: null,
        };
      }

      if (fila.fuenteId !== null && fila.fuenteId !== undefined) {
        const fuenteYaIncluida = consulta.respuesta.fuentes.some((fuente) => fuente.id === Number(fila.fuenteId));
        if (!fuenteYaIncluida) {
          const similitud = Number(fila.similitud);
          consulta.respuesta.fuentes.push({
            id: Number(fila.fuenteId),
            idArticulo: Number(fila.idArticulo),
            tituloArticulo: fila.tituloArticulo,
            similitud,
            porcentajeSimilitud: Number((similitud * 100).toFixed(2)),
          });
        }
      }

      if (fila.calificacionId !== null && fila.calificacionId !== undefined && !consulta.respuesta.calificacion) {
        consulta.respuesta.calificacion = {
          id: Number(fila.calificacionId),
          puntuacion: Number(fila.puntuacion),
          comentario: fila.comentario,
        };
      }
    }

    return [...consultasPorId.values()];
  }
}
