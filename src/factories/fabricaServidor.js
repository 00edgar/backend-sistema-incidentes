import { crearAplicacion } from './fabricaAplicacion.js';
import { crearServicios } from './fabricaServicios.js';

const MILISEGUNDOS_MAXIMOS_DE_APAGADO = 10000;

export function crearServidor(configuracion) {
  const { servicios, verificarBaseDatos, cerrarRecursos } = crearServicios(configuracion);
  const aplicacion = crearAplicacion({ configuracion, servicios, verificarBaseDatos });

  const servidor = aplicacion.listen(configuracion.puerto, () => {
    console.log(`Backend escuchando en http://localhost:${configuracion.puerto}`);
  });

  let apagadoEnCurso = false;

  function apagarOrdenadamente(senal) {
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
    setTimeout(() => process.exit(1), MILISEGUNDOS_MAXIMOS_DE_APAGADO).unref();
  }

  return { servidor, apagarOrdenadamente };
}
