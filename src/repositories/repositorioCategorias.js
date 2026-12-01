export class RepositorioCategorias {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    const filas = await this.clienteMySql.consultar(
      'SELECT id, nombre, descripcion FROM categorias ORDER BY nombre ASC',
    );
    return filas.map((fila) => ({ id: Number(fila.id), nombre: fila.nombre, descripcion: fila.descripcion }));
  }

  async obtenerPorId(idCategoria) {
    const filas = await this.clienteMySql.consultar(
      'SELECT id, nombre, descripcion FROM categorias WHERE id = ? LIMIT 1',
      [idCategoria],
    );
    if (!filas.length) return null;
    return { id: Number(filas[0].id), nombre: filas[0].nombre, descripcion: filas[0].descripcion };
  }
}
