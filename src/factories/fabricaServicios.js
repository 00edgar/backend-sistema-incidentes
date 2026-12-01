import { crearClienteMySql } from '../database/clienteMySql.js';
import { ClienteN8nAsistenteRag } from '../services/clienteN8nAsistenteRag.js';
import { ClienteN8nIndexacion } from '../services/clienteN8nIndexacion.js';
import { ServicioArticulos } from '../services/servicioArticulos.js';
import { ServicioAsistente } from '../services/servicioAsistente.js';
import { ServicioCatalogos } from '../services/servicioCatalogos.js';
import { ServicioIncidentes } from '../services/servicioIncidentes.js';
import { ServicioIndicadores } from '../services/servicioIndicadores.js';
import { crearRepositorios } from './fabricaRepositorios.js';

export function crearServicios(configuracion) {
  const clienteMySql = crearClienteMySql(configuracion.baseDatos);
  const repositorios = crearRepositorios(clienteMySql);
  const asistenteRag = new ClienteN8nAsistenteRag({ configuracionN8n: configuracion.n8n });
  const indexadorArticulos = new ClienteN8nIndexacion({ configuracionN8n: configuracion.n8n });

  const servicios = {
    servicioIncidentes: new ServicioIncidentes(repositorios),
    servicioCatalogos: new ServicioCatalogos(repositorios),
    servicioArticulos: new ServicioArticulos({ ...repositorios, indexadorArticulos }),
    servicioAsistente: new ServicioAsistente({
      ...repositorios,
      asistenteRag,
      configuracionAsistente: configuracion.asistente,
    }),
    servicioIndicadores: new ServicioIndicadores(repositorios),
  };

  return {
    servicios,
    verificarBaseDatos: () => clienteMySql.verificarConexion(),
    cerrarRecursos: () => clienteMySql.cerrar(),
  };
}
