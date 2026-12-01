import { ErrorServicioExterno } from '../models/errores.js';

const ESTADO_RESPONDIDA = 'Respondida';
const ESTADO_SIN_RESULTADOS = 'Sin resultados';

function esTextoNoVacio(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

function esFuenteValida(fuente) {
  return fuente !== null
    && typeof fuente === 'object'
    && Number.isInteger(fuente.idArticulo)
    && fuente.idArticulo > 0
    && typeof fuente.similitud === 'number'
    && fuente.similitud >= 0
    && fuente.similitud <= 1;
}

function normalizarRespuesta(datos) {
  if (datos?.estado === ESTADO_SIN_RESULTADOS) {
    return { estado: ESTADO_SIN_RESULTADOS, mensaje: datos.mensaje ?? 'No hay informacion suficiente' };
  }
  const esRespondidaValida = datos?.estado === ESTADO_RESPONDIDA
    && esTextoNoVacio(datos.solucionSugerida)
    && Array.isArray(datos.pasos)
    && datos.pasos.length > 0
    && datos.pasos.every(esTextoNoVacio)
    && Array.isArray(datos.fuentes)
    && datos.fuentes.every(esFuenteValida);
  if (!esRespondidaValida) return null;
  return {
    estado: ESTADO_RESPONDIDA,
    solucionSugerida: datos.solucionSugerida.trim(),
    pasos: datos.pasos.map((paso) => paso.trim()),
    fuentes: datos.fuentes.map(({ idArticulo, similitud }) => ({ idArticulo, similitud })),
  };
}

async function leerCuerpoJson(respuesta) {
  const texto = await respuesta.text();
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export class ClienteN8nAsistenteRag {
  constructor({ configuracionN8n }) {
    this.configuracionN8n = configuracionN8n;
  }

  async solicitarOrientacion({ idConsulta, idIncidente, descripcion, umbralSimilitud, limiteResultados }) {
    const { urlWebhookAsistenteRag, tokenSecreto, timeoutMilisegundos } = this.configuracionN8n;
    if (!urlWebhookAsistenteRag) {
      throw new ErrorServicioExterno('La direccion del flujo del asistente no esta configurada');
    }

    let respuesta;
    try {
      respuesta = await fetch(urlWebhookAsistenteRag, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-token-secreto': tokenSecreto },
        body: JSON.stringify({ idConsulta, idIncidente, descripcion, umbralSimilitud, limiteResultados }),
        signal: AbortSignal.timeout(timeoutMilisegundos),
      });
    } catch (error) {
      const excedioTiempo = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new ErrorServicioExterno(
        excedioTiempo ? 'El flujo del asistente no respondio a tiempo' : 'No se pudo contactar al flujo del asistente',
      );
    }

    const datos = await leerCuerpoJson(respuesta);
    if (!respuesta.ok) {
      throw new ErrorServicioExterno(
        typeof datos?.mensaje === 'string' ? datos.mensaje : 'El flujo del asistente respondio con un error',
        { codigoHttpOrigen: respuesta.status },
      );
    }
    const normalizada = normalizarRespuesta(datos);
    if (!normalizada) {
      throw new ErrorServicioExterno('El flujo del asistente devolvio una respuesta con formato inesperado');
    }
    return normalizada;
  }
}
