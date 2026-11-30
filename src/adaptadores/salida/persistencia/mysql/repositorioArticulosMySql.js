/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioArticulos con MySQL (mysql2).
 *
 * Responsable: Dev3 | Historia ClickUp: 1.10.2 | RF02
 */

import { PuertoRepositorioArticulos } from '../../../../aplicacion/puertos/salida/puertoRepositorioArticulos.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioArticulosMySql extends PuertoRepositorioArticulos {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async listar(filtros) {
    // TODO: Lista articulos con filtros.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.listar');
  }

  async obtenerPorId(idArticulo) {
    // TODO: Devuelve un articulo o null.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.obtenerPorId');
  }

  async crear(datosArticulo) {
    // TODO: Crea un articulo.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.crear');
  }

  async editar(idArticulo, datosArticulo) {
    // TODO: Edita un articulo.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.editar');
  }

  async cambiarEstado(idArticulo, nuevoEstado) {
    // TODO: Activa o desactiva un articulo.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.cambiarEstado');
  }

  async obtenerElegiblesComoFuente(idsArticulos) {
    // TODO: Solo articulos existentes, activos y verificados.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioArticulosMySql.obtenerElegiblesComoFuente');
  }
}
