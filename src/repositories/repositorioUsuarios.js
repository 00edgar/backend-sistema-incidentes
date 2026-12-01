import { ErrorNoImplementado } from '../models/errores.js';

export class RepositorioUsuarios {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    throw new ErrorNoImplementado('RepositorioUsuarios.listar');
  }

  async obtenerPorId(idUsuario) {
    throw new ErrorNoImplementado('RepositorioUsuarios.obtenerPorId');
  }
}
