import { abrirConexion, cargarVariablesDesdeArchivoEnv, leerConfiguracionConexion } from '../../database/configuracionConexion.js';

const VERSION_MINIMA = [8, 0, 16];

function versionEsSuficiente(texto) {
  const partes = texto.split(/[.-]/).slice(0, 3).map(Number);
  for (let posicion = 0; posicion < VERSION_MINIMA.length; posicion += 1) {
    if ((partes[posicion] || 0) > VERSION_MINIMA[posicion]) return true;
    if ((partes[posicion] || 0) < VERSION_MINIMA[posicion]) return false;
  }
  return true;
}

async function verificar() {
  cargarVariablesDesdeArchivoEnv();
  const configuracion = leerConfiguracionConexion();
  let conexion;
  try {
    conexion = await abrirConexion(configuracion);
    const [[datos]] = await conexion.query('SELECT VERSION() AS version, DATABASE() AS baseDatos, CURRENT_USER() AS usuario, @@character_set_database AS juegoCaracteres');
    const versionValida = versionEsSuficiente(datos.version);
    const etiqueta = versionValida ? 'Cumple    ' : 'No cumple ';
    console.log(`${etiqueta} MySQL ${datos.version}: base ${datos.baseDatos}, usuario ${datos.usuario}, juego de caracteres ${datos.juegoCaracteres}`);
    if (!versionValida) console.log('Se requiere MySQL 8.0.16 o superior para que las restricciones CHECK se apliquen.');
    return versionValida ? 0 : 1;
  } catch (error) {
    console.log(`No cumple  MySQL en ${configuracion.host}:${configuracion.puerto}: ${error.code || error.message}`);
    return 1;
  } finally {
    if (conexion) await conexion.end();
  }
}

verificar().then((codigoSalida) => process.exit(codigoSalida));
