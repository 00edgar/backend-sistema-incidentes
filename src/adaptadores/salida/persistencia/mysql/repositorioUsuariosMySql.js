/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioUsuarios con MySQL (mysql2).
 *
 * Responsable: Dev3 | Historia ClickUp: 1.10.1 | RF01
 */

import { PuertoRepositorioUsuarios } from '../../../../aplicacion/puertos/salida/puertoRepositorioUsuarios.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioUsuariosMySql extends PuertoRepositorioUsuarios {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    // TODO: Lista usuarios.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioUsuariosMySql.listar');
  }

  async obtenerPorId(idUsuario) {
    // TODO: Devuelve un usuario o null.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioUsuariosMySql.obtenerPorId');
  }
}
