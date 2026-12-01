import path from 'node:path';
import { aplicarMigraciones, consultarEstadoMigraciones, ErrorMigracion } from '../database/ejecutorMigraciones.js';
import { abrirConexion, cargarVariablesDesdeArchivoEnv, leerConfiguracionConexion, raizRepositorio } from '../database/configuracionConexion.js';

const carpetaMigraciones = path.join(raizRepositorio, 'src/database/migraciones');
const comando = process.argv[2] || 'aplicar';

async function ejecutar() {
  cargarVariablesDesdeArchivoEnv();
  const configuracion = leerConfiguracionConexion();
  if (!configuracion.usuario || !configuracion.baseDatos) {
    throw new ErrorMigracion('Definir MYSQL_USUARIO y MYSQL_BASE_DATOS en .env', { codigo: 'CONFIGURACION_INCOMPLETA' });
  }
  const conexion = await abrirConexion(configuracion, { multiplesSentencias: true });
  try {
    if (comando === 'estado') {
      const estados = await consultarEstadoMigraciones({ conexion, carpetaMigraciones });
      for (const { nombre, estado } of estados) console.log(`${estado.padEnd(10)} ${nombre}`);
      return estados.some((estado) => estado.estado === 'Modificada') ? 1 : 0;
    }
    if (comando !== 'aplicar') {
      throw new ErrorMigracion(`Comando desconocido: ${comando}. Usar "aplicar" o "estado".`, { codigo: 'COMANDO_DESCONOCIDO' });
    }
    const { aplicadas, omitidas } = await aplicarMigraciones({ conexion, carpetaMigraciones });
    for (const nombre of aplicadas) console.log(`Aplicada   ${nombre}`);
    for (const nombre of omitidas) console.log(`Omitida    ${nombre}`);
    console.log(`Migraciones aplicadas: ${aplicadas.length}. Ya existentes: ${omitidas.length}.`);
    return 0;
  } finally {
    await conexion.end();
  }
}

ejecutar().then((codigoSalida) => process.exit(codigoSalida)).catch((error) => {
  console.error(`No cumple: ${error.message}`);
  process.exit(1);
});
