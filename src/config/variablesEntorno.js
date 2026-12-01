import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(carpetaActual, '../../.env') });

function leerTexto(entorno, nombre, valorPorDefecto) {
  const valor = entorno[nombre];
  return valor === undefined ? valorPorDefecto : String(valor);
}

function leerNumero(entorno, nombre, valorPorDefecto, { entero = true, minimo = 1, maximo = Number.POSITIVE_INFINITY } = {}) {
  const valor = entorno[nombre];
  if (valor === undefined) return valorPorDefecto;
  const numero = typeof valor === 'string' && valor.trim() === '' ? Number.NaN : Number(valor);
  const esValido = Number.isFinite(numero) && (!entero || Number.isInteger(numero)) && numero >= minimo && numero <= maximo;
  if (!esValido) {
    const tipo = entero ? 'un entero' : 'un numero';
    throw new Error(`La variable ${nombre} debe ser ${tipo} entre ${minimo} y ${maximo}.`);
  }
  return numero;
}

export function cargarConfiguracion(entorno = process.env) {
  return Object.freeze({
    puerto: leerNumero(entorno, 'PUERTO_BACKEND', 3000),
    baseDatos: {
      host: leerTexto(entorno, 'MYSQL_HOST', '127.0.0.1'),
      puerto: leerNumero(entorno, 'MYSQL_PUERTO', 3306),
      usuario: leerTexto(entorno, 'MYSQL_USUARIO', ''),
      clave: leerTexto(entorno, 'MYSQL_CLAVE', ''),
      baseDatos: leerTexto(entorno, 'MYSQL_BASE_DATOS', ''),
      conexionesMaximas: leerNumero(entorno, 'MYSQL_CONEXIONES_MAXIMAS', 10),
      timeoutConexionMilisegundos: leerNumero(entorno, 'MYSQL_TIMEOUT_CONEXION_MILISEGUNDOS', 10000),
      timeoutConsultaMilisegundos: leerNumero(entorno, 'MYSQL_TIMEOUT_CONSULTA_MILISEGUNDOS', 15000),
    },
    origenPermitidoFrontend: leerTexto(entorno, 'ORIGEN_PERMITIDO_FRONTEND', 'http://localhost:5500'),
    n8n: {
      urlWebhookAsistenteRag: leerTexto(entorno, 'N8N_URL_WEBHOOK_ASISTENTE_RAG', ''),
      urlWebhookIndexacion: leerTexto(entorno, 'N8N_URL_WEBHOOK_INDEXACION', ''),
      tokenSecreto: leerTexto(entorno, 'N8N_TOKEN_SECRETO', ''),
      timeoutMilisegundos: leerNumero(entorno, 'N8N_TIMEOUT_MILISEGUNDOS', 30000),
    },
    asistente: {
      umbralSimilitud: leerNumero(entorno, 'UMBRAL_SIMILITUD', 0.6, { entero: false, minimo: 0, maximo: 1 }),
      limiteMinimoFuentes: leerNumero(entorno, 'LIMITE_MINIMO_FUENTES', 3),
      limiteMaximoFuentes: leerNumero(entorno, 'LIMITE_MAXIMO_FUENTES', 5),
    },
  });
}
