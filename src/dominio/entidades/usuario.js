/**
 * Entidad de dominio Usuario. Objeto simple, sin dependencias de Express ni de MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 1.5.2 | RF01
 *
 * TODO: Agregar validaciones propias de la entidad (en el constructor o en metodos) y mantener los nombres alineados con las migraciones SQL de base-datos-sistema-incidentes.
 */

export class Usuario {
  constructor({ id, nombre, correo, area }) {
    this.id = id;
    this.nombre = nombre;
    this.correo = correo;
    this.area = area;
  }
}
