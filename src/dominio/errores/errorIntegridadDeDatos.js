import { ErrorDeDominio } from './errorDeDominio.js';

export class ErrorIntegridadDeDatos extends ErrorDeDominio {
  constructor(mensaje = 'Los datos no cumplen las restricciones de integridad.', detalles = null) {
    super(mensaje, { codigoHttp: 400, codigoError: 'INTEGRIDAD_DE_DATOS', detalles });
  }
}
