import { PuertoRepositorioCalificaciones } from '../../../../aplicacion/puertos/salida/puertoRepositorioCalificaciones.js';
import { Calificacion } from '../../../../dominio/entidades/calificacion.js';

const columnasCalificacion = '"id", "idRespuesta", "puntuacion", "comentario"';

export class RepositorioCalificacionesPostgreSQL extends PuertoRepositorioCalificaciones {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async crear({ idRespuesta, puntuacion, comentario = null }) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `INSERT INTO "Calificacion" ("idRespuesta", "puntuacion", "comentario")
       VALUES ($1, $2, $3)
       RETURNING ${columnasCalificacion}`,
      [idRespuesta, puntuacion, comentario],
    );
    return new Calificacion(rows[0]);
  }

  async obtenerPorRespuesta(idRespuestaIA) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasCalificacion} FROM "Calificacion" WHERE "idRespuesta" = $1`,
      [idRespuestaIA],
    );
    return rows.length > 0 ? new Calificacion(rows[0]) : null;
  }
}
