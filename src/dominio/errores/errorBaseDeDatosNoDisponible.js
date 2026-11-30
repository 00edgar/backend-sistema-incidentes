import { ErrorDeDominio } from './errorDeDominio.js';

export class ErrorBaseDeDatosNoDisponible extends ErrorDeDominio {
  constructor(mensaje = 'La base de datos no esta disponible.', detalles = null) {
    super(mensaje, { codigoHttp: 503, codigoError: 'BASE_DE_DATOS_NO_DISPONIBLE', detalles });
  }
}
