import { ErrorControlado, ErrorDeValidacion } from '../models/errores.js';

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: { codigo: 'RUTA_NO_ENCONTRADA', mensaje: `No existe ${req.method} ${req.originalUrl}` } });
}

function esErrorDeCuerpoInvalido(error) {
  return error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large' || error?.type === 'encoding.unsupported';
}

export function manejadorErrores(error, req, res, next) {
  const errorFinal = esErrorDeCuerpoInvalido(error)
    ? new ErrorDeValidacion('Datos de entrada invalidos', [{ campo: 'cuerpo', mensaje: 'El cuerpo de la solicitud no es un JSON valido.' }])
    : error;
  if (errorFinal instanceof ErrorControlado) {
    return res.status(errorFinal.codigoHttp).json({
      error: { codigo: errorFinal.codigoError, mensaje: errorFinal.message, detalles: errorFinal.detalles },
    });
  }
  console.error(errorFinal);
  return res.status(500).json({ error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor' } });
}

export function envolverAsincrono(manejador) {
  return (req, res, next) => {
    Promise.resolve(manejador(req, res, next)).catch(next);
  };
}
