import { crearAplicacion } from './factories/fabricaAplicacion.js';
import { crearServicios } from './factories/fabricaServicios.js';
import { cargarConfiguracion } from './config/variablesEntorno.js';

const configuracion = cargarConfiguracion();
const { servicios, verificarBaseDatos, cerrarRecursos } = crearServicios(configuracion);
const aplicacion = crearAplicacion({ configuracion, servicios, verificarBaseDatos });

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
