import { ErrorDeDominio } from './errorDeDominio.js';

export class ErrorConflictoDeDatos extends ErrorDeDominio {
  constructor(mensaje = 'La operacion entra en conflicto con datos existentes.', detalles = null) {
    super(mensaje, { codigoHttp: 409, codigoError: 'CONFLICTO_DE_DATOS', detalles });
  }
}
