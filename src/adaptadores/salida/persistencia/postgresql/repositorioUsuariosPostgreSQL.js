import { PuertoRepositorioUsuarios } from '../../../../aplicacion/puertos/salida/puertoRepositorioUsuarios.js';
import { Usuario } from '../../../../dominio/entidades/usuario.js';

const columnasUsuario = '"id", "nombre", "correo", "area"';

export class RepositorioUsuariosPostgreSQL extends PuertoRepositorioUsuarios {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async listar() {
    const { rows } = await this.clientePostgreSQL.consultar(`SELECT ${columnasUsuario} FROM "Usuario" ORDER BY "nombre", "id"`);
    return rows.map((fila) => new Usuario(fila));
  }

  async obtenerPorId(idUsuario) {
    const { rows } = await this.clientePostgreSQL.consultar(`SELECT ${columnasUsuario} FROM "Usuario" WHERE "id" = $1`, [idUsuario]);
    return rows.length > 0 ? new Usuario(rows[0]) : null;
  }
}
