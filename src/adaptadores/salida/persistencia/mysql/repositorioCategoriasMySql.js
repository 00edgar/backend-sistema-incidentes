/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioCategorias con MySQL (mysql2).
 *
 * Responsable: Dev3 | Historia ClickUp: 1.10.1 | RF01
 */

import { PuertoRepositorioCategorias } from '../../../../aplicacion/puertos/salida/puertoRepositorioCategorias.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioCategoriasMySql extends PuertoRepositorioCategorias {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async listar() {
    // TODO: Lista categorias.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioCategoriasMySql.listar');
  }

  async obtenerPorId(idCategoria) {
    // TODO: Devuelve una categoria o null.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioCategoriasMySql.obtenerPorId');
  }
}
