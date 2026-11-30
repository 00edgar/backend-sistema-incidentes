import { ErrorBaseDatosNoDisponible } from '../../../../dominio/errores/errorBaseDatosNoDisponible.js';
import { ErrorConflictoDeDatos } from '../../../../dominio/errores/errorConflictoDeDatos.js';
import { ErrorDeDominio } from '../../../../dominio/errores/errorDeDominio.js';
import { ErrorIntegridadDeDatos } from '../../../../dominio/errores/errorIntegridadDeDatos.js';

const CODIGOS_DE_CONFLICTO = new Map([
  ['ER_DUP_ENTRY', 'Ya existe un registro con ese valor unico.'],
  ['ER_ROW_IS_REFERENCED', 'El registro esta en uso por otros datos y no se puede eliminar.'],
  ['ER_ROW_IS_REFERENCED_2', 'El registro esta en uso por otros datos y no se puede eliminar.'],
]);

const CODIGOS_DE_INTEGRIDAD = new Map([
  ['ER_NO_REFERENCED_ROW', 'Se hace referencia a un registro que no existe.'],
  ['ER_NO_REFERENCED_ROW_2', 'Se hace referencia a un registro que no existe.'],
  ['ER_CHECK_CONSTRAINT_VIOLATED', 'Un valor no cumple las reglas de validacion de la base de datos.'],
  ['ER_BAD_NULL_ERROR', 'Falta un dato obligatorio.'],
  ['ER_NO_DEFAULT_FOR_FIELD', 'Falta un dato obligatorio.'],
  ['ER_DATA_TOO_LONG', 'Un texto supera la longitud permitida.'],
  ['WARN_DATA_TRUNCATED', 'Un valor no pertenece a los valores permitidos.'],
  ['ER_TRUNCATED_WRONG_VALUE', 'Un valor tiene un formato invalido.'],
  ['ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'Un valor tiene un formato invalido.'],
  ['ER_WARN_DATA_OUT_OF_RANGE', 'Un numero esta fuera del rango permitido.'],
  ['ER_DATA_OUT_OF_RANGE', 'Un numero esta fuera del rango permitido.'],
]);

const CODIGOS_DE_NO_DISPONIBILIDAD = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EPIPE',
  'EHOSTUNREACH',
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  'PROTOCOL_SEQUENCE_TIMEOUT',
  'POOL_CLOSED',
  'ER_ACCESS_DENIED_ERROR',
  'ER_DBACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_CON_COUNT_ERROR',
  'ER_SERVER_SHUTDOWN',
  'ER_QUERY_INTERRUPTED',
  'ER_LOCK_WAIT_TIMEOUT',
  'ER_LOCK_DEADLOCK',
]);

export function traducirErrorBaseDatos(error) {
  if (error instanceof ErrorDeDominio) return error;
  const codigo = error && error.code;
  const detallesTecnicos = { codigoMySql: codigo };
  if (CODIGOS_DE_CONFLICTO.has(codigo)) return new ErrorConflictoDeDatos(CODIGOS_DE_CONFLICTO.get(codigo), detallesTecnicos);
  if (CODIGOS_DE_INTEGRIDAD.has(codigo)) return new ErrorIntegridadDeDatos(CODIGOS_DE_INTEGRIDAD.get(codigo), detallesTecnicos);
  if (CODIGOS_DE_NO_DISPONIBILIDAD.has(codigo) || (error && error.message === 'Pool is closed.')) {
    return new ErrorBaseDatosNoDisponible(undefined, detallesTecnicos);
  }
  return error;
}
