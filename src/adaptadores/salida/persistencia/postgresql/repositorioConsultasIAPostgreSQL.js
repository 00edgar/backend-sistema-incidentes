import { PuertoRepositorioConsultasIA } from '../../../../aplicacion/puertos/salida/puertoRepositorioConsultasIA.js';
import { ConsultaIA } from '../../../../dominio/entidades/consultaIA.js';
import { RespuestaIA } from '../../../../dominio/entidades/respuestaIA.js';
import { ESTADOS_CONSULTA_IA } from '../../../../dominio/constantes/estadosConsultaIA.js';
import { ErrorNoEncontrado } from '../../../../dominio/errores/errorNoEncontrado.js';

const columnasConsulta = '"id", "idIncidente", "pregunta", "fecha", "estado"';
const columnasRespuesta = '"id", "idConsulta", "respuesta", "fecha"';

function agruparPorClave(elementos, nombreClave) {
  const grupos = new Map();
  for (const elemento of elementos) {
    const clave = elemento[nombreClave];
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(elemento);
  }
  return grupos;
}

export class RepositorioConsultasIAPostgreSQL extends PuertoRepositorioConsultasIA {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async crearPendiente({ idIncidente, pregunta }) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `INSERT INTO "ConsultaIA" ("idIncidente", "pregunta") VALUES ($1, $2) RETURNING ${columnasConsulta}`,
      [idIncidente, pregunta],
    );
    return new ConsultaIA(rows[0]);
  }

  async registrarRespuesta({ idConsulta, respuesta, fuentes = [], estado }) {
    const estadoFinal = estado ?? (fuentes.length > 0 ? ESTADOS_CONSULTA_IA.RESPONDIDA : ESTADOS_CONSULTA_IA.SIN_RESULTADOS);
    return this.clientePostgreSQL.ejecutarEnTransaccion(async (consultarEnTransaccion) => {
      const consultaActualizada = await consultarEnTransaccion(
        `UPDATE "ConsultaIA" SET "estado" = $2::"EstadoConsultaIA" WHERE "id" = $1 RETURNING ${columnasConsulta}`,
        [idConsulta, estadoFinal],
      );
      if (consultaActualizada.rows.length === 0) {
        throw new ErrorNoEncontrado('La consulta indicada no existe.');
      }
      const respuestaInsertada = await consultarEnTransaccion(
        `INSERT INTO "RespuestaIA" ("idConsulta", "respuesta") VALUES ($1, $2) RETURNING ${columnasRespuesta}`,
        [idConsulta, respuesta],
      );
      const idRespuesta = respuestaInsertada.rows[0].id;
      let fuentesInsertadas = [];
      if (fuentes.length > 0) {
        const resultadoFuentes = await consultarEnTransaccion(
          `INSERT INTO "FuenteRespuesta" ("idRespuesta", "idArticulo", "similitud")
           SELECT $1, "idArticulo", "similitud" FROM unnest($2::int[], $3::float8[]) AS "fuente"("idArticulo", "similitud")
           RETURNING "id", "idRespuesta", "idArticulo", "similitud"`,
          [idRespuesta, fuentes.map((fuente) => fuente.idArticulo), fuentes.map((fuente) => fuente.similitud)],
        );
        fuentesInsertadas = resultadoFuentes.rows;
      }
      return {
        consulta: new ConsultaIA(consultaActualizada.rows[0]),
        respuesta: new RespuestaIA(respuestaInsertada.rows[0]),
        fuentes: fuentesInsertadas,
      };
    });
  }

  async actualizarEstado(idConsulta, nuevoEstado) {
    const { rows } = await this.clientePostgreSQL.consultar(
      `UPDATE "ConsultaIA" SET "estado" = $2::"EstadoConsultaIA" WHERE "id" = $1 RETURNING ${columnasConsulta}`,
      [idConsulta, nuevoEstado],
    );
    return rows.length > 0 ? new ConsultaIA(rows[0]) : null;
  }

  async listarPorIncidente(idIncidente) {
    const { rows: consultas } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasConsulta} FROM "ConsultaIA" WHERE "idIncidente" = $1 ORDER BY "fecha" DESC, "id" DESC`,
      [idIncidente],
    );
    if (consultas.length === 0) return [];
    const idsConsultas = consultas.map((consulta) => consulta.id);
    const { rows: respuestas } = await this.clientePostgreSQL.consultar(
      `SELECT ${columnasRespuesta} FROM "RespuestaIA" WHERE "idConsulta" = ANY($1::int[]) ORDER BY "fecha", "id"`,
      [idsConsultas],
    );
    const idsRespuestas = respuestas.map((respuesta) => respuesta.id);
    const [{ rows: fuentes }, { rows: calificaciones }] = await Promise.all([
      this.clientePostgreSQL.consultar(
        `SELECT "fuente"."id", "fuente"."idRespuesta", "fuente"."idArticulo", "articulo"."titulo", "fuente"."similitud"
         FROM "FuenteRespuesta" AS "fuente"
         JOIN "ArticuloConocimiento" AS "articulo" ON "articulo"."id" = "fuente"."idArticulo"
         WHERE "fuente"."idRespuesta" = ANY($1::int[])
         ORDER BY "fuente"."similitud" DESC, "fuente"."id"`,
        [idsRespuestas],
      ),
      this.clientePostgreSQL.consultar(
        `SELECT "id", "idRespuesta", "puntuacion", "comentario" FROM "Calificacion" WHERE "idRespuesta" = ANY($1::int[])`,
        [idsRespuestas],
      ),
    ]);
    const respuestasPorConsulta = agruparPorClave(respuestas, 'idConsulta');
    const fuentesPorRespuesta = agruparPorClave(fuentes, 'idRespuesta');
    const calificacionesPorRespuesta = new Map(calificaciones.map((calificacion) => [calificacion.idRespuesta, calificacion]));
    return consultas.map((consulta) => ({
      ...new ConsultaIA(consulta),
      respuestas: (respuestasPorConsulta.get(consulta.id) ?? []).map((respuesta) => ({
        ...new RespuestaIA(respuesta),
        fuentes: fuentesPorRespuesta.get(respuesta.id) ?? [],
        calificacion: calificacionesPorRespuesta.get(respuesta.id) ?? null,
      })),
    }));
  }
}
