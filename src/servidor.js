/**
 * Punto de entrada: carga configuracion, arma dependencias y levanta el servidor HTTP.
 *
 * Responsable: Dev3 | Historia ClickUp: 1.8.2 | Transversal
 */

import { cargarConfiguracion } from './configuracion/variablesEntorno.js';
import { construirContenedorDependencias } from './configuracion/contenedorDependencias.js';
import { crearAplicacion } from './aplicacion.js';

const configuracion = cargarConfiguracion();
const { controladores, verificarBaseDatos, cerrarRecursos } = construirContenedorDependencias(configuracion);
const aplicacion = crearAplicacion({ configuracion, controladores, verificarBaseDatos });

const servidor = aplicacion.listen(configuracion.puerto, () => {
  console.log(`Backend escuchando en http://localhost:${configuracion.puerto}`);
});

let apagadoEnCurso = false;

async function apagarOrdenadamente(senal) {
  if (apagadoEnCurso) return;
  apagadoEnCurso = true;
  console.log(`Senal ${senal} recibida: cerrando servidor y conexiones.`);
  servidor.close(async () => {
    try {
      await cerrarRecursos();
      process.exit(0);
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGINT', () => apagarOrdenadamente('SIGINT'));
process.on('SIGTERM', () => apagarOrdenadamente('SIGTERM'));
