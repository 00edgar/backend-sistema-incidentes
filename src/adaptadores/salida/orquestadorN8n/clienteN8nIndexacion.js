import { PuertoIndexadorArticulos } from '../../../aplicacion/puertos/salida/puertoIndexadorArticulos.js';
import { ErrorServicioExterno } from '../../../dominio/errores/errorServicioExterno.js';

const CAMPOS_RESPUESTA = ['indexados', 'actualizados', 'eliminados'];

function esRespuestaDeIndexacionValida(datos) {
  return datos !== null
    && typeof datos === 'object'
    && CAMPOS_RESPUESTA.every((campo) => Number.isInteger(datos[campo]) && datos[campo] >= 0);
}

async function leerCuerpoJson(respuesta) {
  const texto = await respuesta.text();
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export class ClienteN8nIndexacion extends PuertoIndexadorArticulos {
  constructor({ configuracionN8n }) {
    super();
    this.configuracionN8n = configuracionN8n;
  }

  async solicitarIndexacion({ modo, idsArticulos }) {
    const { urlWebhookIndexacion, tokenSecreto, timeoutMilisegundos } = this.configuracionN8n;
    if (!urlWebhookIndexacion) {
      throw new ErrorServicioExterno('La direccion del flujo de indexacion no esta configurada');
    }

    let respuesta;
    try {
      respuesta = await fetch(urlWebhookIndexacion, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-token-secreto': tokenSecreto },
        body: JSON.stringify({ modo, idsArticulos }),
        signal: AbortSignal.timeout(timeoutMilisegundos),
      });
    } catch (error) {
      const excedioTiempo = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new ErrorServicioExterno(
        excedioTiempo ? 'El flujo de indexacion no respondio a tiempo' : 'No se pudo contactar al flujo de indexacion',
      );
    }

    const datos = await leerCuerpoJson(respuesta);

    if (!respuesta.ok) {
      throw new ErrorServicioExterno(datos?.mensaje ?? 'El flujo de indexacion respondio con un error', {
        codigoHttpOrigen: respuesta.status,
      });
    }
    if (!esRespuestaDeIndexacionValida(datos)) {
      throw new ErrorServicioExterno('El flujo de indexacion devolvio una respuesta con formato inesperado');
    }

    return { indexados: datos.indexados, actualizados: datos.actualizados, eliminados: datos.eliminados };
  }
}
