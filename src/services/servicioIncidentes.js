import { ErrorNoImplementado } from '../models/errores.js';

export class ServicioIncidentes {
  constructor({ repositorioIncidentes, repositorioUsuarios, repositorioCategorias }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioUsuarios = repositorioUsuarios;
    this.repositorioCategorias = repositorioCategorias;
  }

  async registrar(entrada) {
    throw new ErrorNoImplementado('ServicioIncidentes.registrar');
  }

  async listar(filtros) {
    throw new ErrorNoImplementado('ServicioIncidentes.listar');
  }

  async obtenerPorId(entrada) {
    throw new ErrorNoImplementado('ServicioIncidentes.obtenerPorId');
  }

  async actualizarEstado(entrada) {
    throw new ErrorNoImplementado('ServicioIncidentes.actualizarEstado');
  }
}
