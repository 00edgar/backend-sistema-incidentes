import { ErrorNoImplementado } from '../../../dominio/errores/errorNoImplementado.js';

export class PuertoIndexadorArticulos {
  async solicitarIndexacion(solicitud) {
    throw new ErrorNoImplementado('PuertoIndexadorArticulos.solicitarIndexacion');
  }
}
