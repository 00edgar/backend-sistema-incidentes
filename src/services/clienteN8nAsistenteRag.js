import { ErrorNoImplementado } from '../models/errores.js';

export class ClienteN8nAsistenteRag {
  constructor({ configuracionN8n }) {
    this.configuracionN8n = configuracionN8n;
  }

  async solicitarOrientacion(solicitud) {
    throw new ErrorNoImplementado('ClienteN8nAsistenteRag.solicitarOrientacion');
  }
}
