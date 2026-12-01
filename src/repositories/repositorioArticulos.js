import { ErrorNoImplementado } from '../models/errores.js';

export class RepositorioArticulos {
  constructor({ clienteMySql }) {
    this.clienteMySql = clienteMySql;
  }

  async listar(filtros) {
    throw new ErrorNoImplementado('RepositorioArticulos.listar');
  }

  async obtenerPorId(idArticulo) {
    throw new ErrorNoImplementado('RepositorioArticulos.obtenerPorId');
  }

  async crear(datosArticulo) {
    throw new ErrorNoImplementado('RepositorioArticulos.crear');
  }

  async editar(idArticulo, datosArticulo) {
    throw new ErrorNoImplementado('RepositorioArticulos.editar');
  }

  async cambiarEstado(idArticulo, nuevoEstado) {
    throw new ErrorNoImplementado('RepositorioArticulos.cambiarEstado');
  }

  async obtenerElegiblesComoFuente(idsArticulos) {
    throw new ErrorNoImplementado('RepositorioArticulos.obtenerElegiblesComoFuente');
  }
}
