import { ErrorBaseDeDatosNoDisponible } from '../../../../dominio/errores/errorBaseDeDatosNoDisponible.js';
import { ErrorDeDominio } from '../../../../dominio/errores/errorDeDominio.js';
import { ErrorDeValidacion } from '../../../../dominio/errores/errorDeValidacion.js';
import { ErrorReglaDeNegocio } from '../../../../dominio/errores/errorReglaDeNegocio.js';

const codigosDeConexion = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EPIPE',
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '53300',
  '57P01',
  '57P02',
  '57P03',
]);

const codigosDeDatosInvalidos = new Set(['23502', '23514', '22P02', '22007', '22003', '22001', '22008']);

const patronConexionPerdida = /timeout|terminated|connection|ended/i;

function describirRestriccion(error) {
  return { restriccion: error.constraint ?? null, tabla: error.table ?? null, columna: error.column ?? null };
}

export function traducirErrorPostgreSQL(error) {
  if (error instanceof ErrorDeDominio) return error;
  const codigo = error?.code;
  if (codigo === '23505') {
    return new ErrorReglaDeNegocio('Ya existe un registro con el mismo valor unico.', describirRestriccion(error));
  }
  if (codigo === '23503') {
    return new ErrorReglaDeNegocio('La operacion referencia un registro que no existe o que esta en uso.', describirRestriccion(error));
  }
  if (codigosDeDatosInvalidos.has(codigo)) {
    return new ErrorDeValidacion('Los datos no cumplen las restricciones de la base de datos.', describirRestriccion(error));
  }
  if (codigo === '42P01' || codigo === '3F000') {
    return new ErrorBaseDeDatosNoDisponible('El modelo de datos no esta creado. Aplique las migraciones del repositorio base-datos-sistema-incidentes.');
  }
  if (codigo === '57014') {
    return new ErrorBaseDeDatosNoDisponible('La consulta a la base de datos tardo demasiado.');
  }
  if (codigosDeConexion.has(codigo) || (codigo === undefined && patronConexionPerdida.test(error?.message ?? ''))) {
    return new ErrorBaseDeDatosNoDisponible('No se pudo conectar con la base de datos.');
  }
  return error;
}
