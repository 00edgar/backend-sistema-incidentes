/**
 * Entidad de dominio RespuestaAsistente. Objeto simple, sin dependencias de Express ni de MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 1.5.2 | RF05, RF08
 *
 * TODO: Agregar validaciones propias de la entidad (en el constructor o en metodos) y mantener los nombres alineados con las migraciones SQL de base-datos-sistema-incidentes.
 */

export class RespuestaAsistente {
  constructor({ id, idConsulta, respuesta, fecha }) {
    this.id = id;
    this.idConsulta = idConsulta;
    this.respuesta = respuesta;
    this.fecha = fecha;
  }
}
