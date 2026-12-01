import { ErrorNoImplementado } from '../models/errores.js';

export class RepositorioCategorias {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    throw new ErrorNoImplementado('RepositorioCategorias.listar');
  }

  async obtenerPorId(idCategoria) {
    throw new ErrorNoImplementado('RepositorioCategorias.obtenerPorId');
  }
}
