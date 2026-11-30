import { ErrorDeDominio } from './errorDeDominio.js';

export class ErrorBaseDatosNoDisponible extends ErrorDeDominio {
  constructor(mensaje = 'La base de datos no esta disponible. Intente de nuevo en unos momentos.', detalles = null) {
    super(mensaje, { codigoHttp: 503, codigoError: 'BASE_DE_DATOS_NO_DISPONIBLE', detalles });
  }
}
