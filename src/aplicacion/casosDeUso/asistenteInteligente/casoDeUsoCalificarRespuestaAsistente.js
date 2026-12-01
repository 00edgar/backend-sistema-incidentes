/**
 * CASO DE USO. Guarda la calificacion de 1 a 5 de una respuesta. Orquesta reglas de dominio y puertos; no conoce Express ni MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 *
 * TODO: Implementar ejecutar(entrada). Hoy responde 501 (no implementado).
 */

import { ErrorDeValidacion } from '../../../dominio/errores/errorDeValidacion.js';
import { ErrorNoEncontrado } from '../../../dominio/errores/errorNoEncontrado.js';
import { ErrorConflictoDeDatos } from '../../../dominio/errores/errorConflictoDeDatos.js';
import { validarPuntuacion } from '../../../dominio/reglas/reglaPuntuacionCalificacion.js';

export class CasoDeUsoCalificarRespuestaAsistente {
  constructor({ repositorioCalificaciones }) {
    this.repositorioCalificaciones = repositorioCalificaciones;
  }

  async ejecutar(entrada) {
    const idRespuestaAsistente = entrada.idRespuestaAsistente ?? entrada.respuestaId;
    const puntuacion = validarPuntuacion(entrada.puntuacion);
    if (entrada.comentario !== undefined && typeof entrada.comentario !== 'string') {
      throw new ErrorDeValidacion('comentario debe ser texto.');
    }

    const comentarioLimpio = entrada.comentario?.trim();
    if (comentarioLimpio && comentarioLimpio.length > 500) {
      throw new ErrorDeValidacion('comentario no puede superar 500 caracteres.');
    }

    if (!await this.repositorioCalificaciones.respuestaExiste(idRespuestaAsistente)) {
      throw new ErrorNoEncontrado('La respuesta del asistente no existe.');
    }
    if (await this.repositorioCalificaciones.obtenerPorRespuesta(idRespuestaAsistente)) {
      throw new ErrorConflictoDeDatos('La respuesta ya tiene una calificacion.');
    }

    return this.repositorioCalificaciones.crear({
      idRespuestaAsistente,
      puntuacion,
      comentario: comentarioLimpio || null,
    });
  }
}
