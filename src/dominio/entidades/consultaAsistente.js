/**
 * Entidad de dominio ConsultaAsistente. Objeto simple, sin dependencias de Express ni de MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 1.5.2 | RF05, RF08
 *
 * TODO: Agregar validaciones propias de la entidad (en el constructor o en metodos) y mantener los nombres alineados con las migraciones SQL de base-datos-sistema-incidentes.
 */

export class ConsultaAsistente {
  constructor({ id, idIncidente, pregunta, fecha, estado }) {
    this.id = id;
    this.idIncidente = idIncidente;
    this.pregunta = pregunta;
    this.fecha = fecha;
    this.estado = estado;
  }
}
