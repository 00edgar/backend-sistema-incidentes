import { PuertoRepositorioCategorias } from '../../../../aplicacion/puertos/salida/puertoRepositorioCategorias.js';
import { Categoria } from '../../../../dominio/entidades/categoria.js';

const columnasCategoria = '"id", "nombre", "descripcion"';

export class RepositorioCategoriasPostgreSQL extends PuertoRepositorioCategorias {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async listar() {
    const { rows } = await this.clientePostgreSQL.consultar(`SELECT ${columnasCategoria} FROM "Categoria" ORDER BY "nombre", "id"`);
    return rows.map((fila) => new Categoria(fila));
  }

  async obtenerPorId(idCategoria) {
    const { rows } = await this.clientePostgreSQL.consultar(`SELECT ${columnasCategoria} FROM "Categoria" WHERE "id" = $1`, [idCategoria]);
    return rows.length > 0 ? new Categoria(rows[0]) : null;
  }
}
