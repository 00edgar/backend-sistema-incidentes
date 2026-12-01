function convertirUsuario(fila) {
  return { id: Number(fila.id), nombre: fila.nombre, correo: fila.correo, area: fila.area };
}

export class RepositorioUsuarios {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    const filas = await this.clienteMySql.consultar(
      'SELECT id, nombre, correo, area FROM usuarios ORDER BY nombre ASC',
    );
    return filas.map(convertirUsuario);
  }

  async obtenerPorId(idUsuario) {
    const filas = await this.clienteMySql.consultar(
      'SELECT id, nombre, correo, area FROM usuarios WHERE id = ? LIMIT 1',
      [idUsuario],
    );
    return filas.length ? convertirUsuario(filas[0]) : null;
  }
}
