import {
  LISTA_MODOS_INDEXACION,
  MAXIMO_IDS_POR_SOLICITUD_INDEXACION,
  MODOS_INDEXACION,
} from '../models/constantes.js';
import { ErrorDeValidacion, ErrorNoImplementado } from '../models/errores.js';

export class ServicioArticulos {
  constructor({ repositorioArticulos, indexadorArticulos }) {
    this.repositorioArticulos = repositorioArticulos;
    this.indexadorArticulos = indexadorArticulos;
  }

  async listar(filtros) {
    throw new ErrorNoImplementado('ServicioArticulos.listar');
  }

  async crear(entrada) {
    throw new ErrorNoImplementado('ServicioArticulos.crear');
  }

  async editar(entrada) {
    throw new ErrorNoImplementado('ServicioArticulos.editar');
  }

  async cambiarEstado(entrada) {
    throw new ErrorNoImplementado('ServicioArticulos.cambiarEstado');
  }

  async solicitarIndexacion({ modo, idsArticulos = [] }) {
    if (!LISTA_MODOS_INDEXACION.includes(modo)) {
      throw new ErrorDeValidacion('El modo de indexacion no es valido', { modosPermitidos: LISTA_MODOS_INDEXACION });
    }
    const idsSinRepetir = [...new Set(idsArticulos)];
    const necesitaIds = modo !== MODOS_INDEXACION.TODOS;
    if (necesitaIds && idsSinRepetir.length === 0) {
      throw new ErrorDeValidacion('Indicar al menos un idArticulo para este modo de indexacion');
    }
    if (idsSinRepetir.length > MAXIMO_IDS_POR_SOLICITUD_INDEXACION) {
      throw new ErrorDeValidacion(`Se admiten como maximo ${MAXIMO_IDS_POR_SOLICITUD_INDEXACION} articulos por solicitud`);
    }
    return this.indexadorArticulos.solicitarIndexacion({
      modo,
      idsArticulos: necesitaIds ? idsSinRepetir : [],
    });
  }
}
