import { cargarDatosIniciales } from '../../src/commands/cargarDatosIniciales.js';
import { crearClienteMySql } from '../../src/database/clienteMySql.js';
import { crearAplicacion } from '../../src/factories/fabricaAplicacion.js';
import { crearRepositorios } from '../../src/factories/fabricaRepositorios.js';
import { ClienteN8nAsistenteRag } from '../../src/services/clienteN8nAsistenteRag.js';
import { ClienteN8nIndexacion } from '../../src/services/clienteN8nIndexacion.js';
import { ServicioArticulos } from '../../src/services/servicioArticulos.js';
import { ServicioAsistente } from '../../src/services/servicioAsistente.js';
import { ServicioCatalogos } from '../../src/services/servicioCatalogos.js';
import { ServicioIncidentes } from '../../src/services/servicioIncidentes.js';
import { ServicioIndicadores } from '../../src/services/servicioIndicadores.js';
import { prepararBaseDatosDePrueba } from './baseDatosDePruebaModelo.js';

const CONFIGURACION_ASISTENTE = { umbralSimilitud: 0.6, limiteMinimoFuentes: 3, limiteMaximoFuentes: 5 };

export async function levantarAplicacionDePrueba({ configuracionN8n = {}, sembrar = true } = {}) {
  const entorno = await prepararBaseDatosDePrueba();
  if (!entorno.disponible) return { disponible: false, motivo: entorno.motivo };
  if (sembrar) await cargarDatosIniciales({ conexion: entorno.conexion, registrar: () => {} });

  const clienteMySql = crearClienteMySql(entorno.configuracion);
  const repositorios = crearRepositorios(clienteMySql);
  const n8n = {
    urlWebhookAsistenteRag: '',
    urlWebhookIndexacion: '',
    tokenSecreto: 'secreto-de-prueba',
    timeoutMilisegundos: 3000,
    ...configuracionN8n,
  };
  const servicios = {
    servicioIncidentes: new ServicioIncidentes(repositorios),
    servicioCatalogos: new ServicioCatalogos(repositorios),
    servicioArticulos: new ServicioArticulos({ ...repositorios, indexadorArticulos: new ClienteN8nIndexacion({ configuracionN8n: n8n }) }),
    servicioAsistente: new ServicioAsistente({
      ...repositorios,
      asistenteRag: new ClienteN8nAsistenteRag({ configuracionN8n: n8n }),
      configuracionAsistente: CONFIGURACION_ASISTENTE,
    }),
    servicioIndicadores: new ServicioIndicadores(repositorios),
  };
  const aplicacion = crearAplicacion({
    configuracion: { origenPermitidoFrontend: '*' },
    servicios,
    verificarBaseDatos: () => clienteMySql.verificarConexion(),
  });
  const servidor = await new Promise((resolver) => {
    const instancia = aplicacion.listen(0, '127.0.0.1', () => resolver(instancia));
  });
  const url = `http://127.0.0.1:${servidor.address().port}/api`;

  async function solicitar(metodo, ruta, cuerpo) {
    const respuesta = await fetch(`${url}${ruta}`, {
      method: metodo,
      headers: cuerpo === undefined ? {} : { 'content-type': 'application/json' },
      body: cuerpo === undefined ? undefined : (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
    });
    const texto = await respuesta.text();
    return { estado: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
  }

  return {
    disponible: true,
    url,
    solicitar,
    conexion: entorno.conexion,
    clienteMySql,
    async cerrar() {
      await new Promise((resolver) => servidor.close(resolver));
      await clienteMySql.cerrar();
      await entorno.limpiar();
    },
  };
}
