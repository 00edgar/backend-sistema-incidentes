import {
  ESTADOS_ARTICULO,
  LISTA_MODOS_INDEXACION,
  MAXIMO_IDS_POR_SOLICITUD_INDEXACION,
  MODOS_INDEXACION,
} from '../models/constantes.js';
import { ErrorDeValidacion, ErrorNoEncontrado } from '../models/errores.js';

export class ServicioArticulos {
  constructor({ repositorioArticulos, indexadorArticulos }) {
    this.repositorioArticulos = repositorioArticulos;
    this.indexadorArticulos = indexadorArticulos;
  }

  listar(filtros) {
    return this.repositorioArticulos.listar(filtros);
  }

  crear(entrada) {
    return this.repositorioArticulos.crear({
      ...entrada,
      estado: entrada.estado ?? ESTADOS_ARTICULO.ACTIVO,
      verificado: entrada.verificado ?? false,
    });
  }

  async editar({ idArticulo, ...contenido }) {
    const articulo = await this.exigirArticulo(idArticulo);
    return this.repositorioArticulos.editar(idArticulo, {
      ...contenido,
      verificado: contenido.verificado ?? articulo.verificado,
    });
  }

  async cambiarEstado({ idArticulo, estado }) {
    await this.exigirArticulo(idArticulo);
    return this.repositorioArticulos.cambiarEstado(idArticulo, estado);
  }

  async exigirArticulo(idArticulo) {
    const articulo = await this.repositorioArticulos.obtenerPorId(idArticulo);
    if (!articulo) throw new ErrorNoEncontrado('El articulo solicitado no existe.');
    return articulo;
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
