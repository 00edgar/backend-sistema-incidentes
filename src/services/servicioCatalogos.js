import { ErrorNoImplementado } from '../models/errores.js';

export class ServicioCatalogos {
  constructor({ repositorioUsuarios, repositorioCategorias }) {
    this.repositorioUsuarios = repositorioUsuarios;
    this.repositorioCategorias = repositorioCategorias;
  }

  async listarUsuarios() {
    throw new ErrorNoImplementado('ServicioCatalogos.listarUsuarios');
  }

  async listarCategorias() {
    throw new ErrorNoImplementado('ServicioCatalogos.listarCategorias');
  }
}
