export class ServicioCatalogos {
  constructor({ repositorioUsuarios, repositorioCategorias }) {
    this.repositorioUsuarios = repositorioUsuarios;
    this.repositorioCategorias = repositorioCategorias;
  }

  listarUsuarios() {
    return this.repositorioUsuarios.listar();
  }

  listarCategorias() {
    return this.repositorioCategorias.listar();
  }
}
