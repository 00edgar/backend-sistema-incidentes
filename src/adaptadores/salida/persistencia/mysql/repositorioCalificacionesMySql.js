/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioCalificaciones con MySQL (mysql2).
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 */

import { PuertoRepositorioCalificaciones } from '../../../../aplicacion/puertos/salida/puertoRepositorioCalificaciones.js';
import { ErrorNoEncontrado } from '../../../../dominio/errores/errorNoEncontrado.js';
import { ErrorConflictoDeDatos } from '../../../../dominio/errores/errorConflictoDeDatos.js';

function mapearCalificacion(fila) {
  return {
    id: Number(fila.id),
    idRespuesta: Number(fila.idRespuesta),
    puntuacion: Number(fila.puntuacion),
    comentario: fila.comentario,
  };
}

export class RepositorioCalificacionesMySql extends PuertoRepositorioCalificaciones {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async respuestaExiste(idRespuestaAsistente) {
    const filas = await this.clienteMySql.consultar(
      'SELECT id FROM respuestas_asistente WHERE id = ? LIMIT 1',
      [idRespuestaAsistente],
    );
    return filas.length > 0;
  }

  async crear(datosCalificacion) {
    return this.clienteMySql.ejecutarEnTransaccion(async (transaccion) => {
      // Bloquear la respuesta serializa las calificaciones aunque la tabla no tenga indice unico.
      const respuestas = await transaccion.consultar(
        'SELECT id FROM respuestas_asistente WHERE id = ? FOR UPDATE',
        [datosCalificacion.idRespuestaAsistente],
      );
      if (!respuestas.length) {
        throw new ErrorNoEncontrado('La respuesta del asistente no existe.');
      }

      const calificacionesExistentes = await transaccion.consultar(
        'SELECT id FROM calificaciones WHERE idRespuesta = ? LIMIT 1 FOR UPDATE',
        [datosCalificacion.idRespuestaAsistente],
      );
      if (calificacionesExistentes.length) {
        throw new ErrorConflictoDeDatos('La respuesta ya tiene una calificacion.');
      }

      const insercion = await transaccion.ejecutar(
        'INSERT INTO calificaciones (idRespuesta, puntuacion, comentario) VALUES (?, ?, ?)',
        [datosCalificacion.idRespuestaAsistente, datosCalificacion.puntuacion, datosCalificacion.comentario],
      );
      const [fila] = await transaccion.consultar(
        'SELECT id, idRespuesta, puntuacion, comentario FROM calificaciones WHERE id = ? LIMIT 1',
        [insercion.idInsertado],
      );
      if (!fila) throw new Error('No se pudo recuperar la calificacion guardada.');
      return mapearCalificacion(fila);
    });
  }

  async obtenerPorRespuesta(idRespuestaAsistente) {
    const filas = await this.clienteMySql.consultar(
      'SELECT id, idRespuesta, puntuacion, comentario FROM calificaciones WHERE idRespuesta = ? LIMIT 1',
      [idRespuestaAsistente],
    );
    return filas.length ? mapearCalificacion(filas[0]) : null;
  }
}
