import { ErrorConflictoDeDatos, ErrorDeValidacion, ErrorNoEncontrado, ErrorNoImplementado } from '../models/errores.js';
import { validarPuntuacion } from '../models/reglas.js';

export class ServicioAsistente {
  constructor({
    repositorioIncidentes,
    repositorioConsultasAsistente,
    repositorioArticulos,
    repositorioCalificaciones,
    asistenteRag,
    configuracionAsistente,
  }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioConsultasAsistente = repositorioConsultasAsistente;
    this.repositorioArticulos = repositorioArticulos;
    this.repositorioCalificaciones = repositorioCalificaciones;
    this.asistenteRag = asistenteRag;
    this.configuracionAsistente = configuracionAsistente;
  }

  async solicitarAsistencia(entrada) {
    throw new ErrorNoImplementado('ServicioAsistente.solicitarAsistencia');
  }

  async obtenerHistorial(entrada) {
    const incidente = await this.repositorioIncidentes.obtenerPorId(entrada.idIncidente);
    if (!incidente) {
      throw new ErrorNoEncontrado('El incidente solicitado no existe.');
    }
    return this.repositorioConsultasAsistente.listarPorIncidente(entrada.idIncidente);
  }

  async calificarRespuesta(entrada) {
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
