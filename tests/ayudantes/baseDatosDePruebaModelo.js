import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { aplicarMigraciones } from '../../src/database/ejecutorMigraciones.js';
import { abrirConexion, cargarVariablesDesdeArchivoEnv, leerConfiguracionConexion, raizRepositorio } from '../../src/database/configuracionConexion.js';

export const carpetaMigraciones = path.join(raizRepositorio, 'src/database/migraciones');

export async function prepararBaseDatosDePrueba({ aplicarModelo = true } = {}) {
  cargarVariablesDesdeArchivoEnv();
  const configuracion = leerConfiguracionConexion();
  if (!configuracion.usuario) return { disponible: false, motivo: 'MYSQL_USUARIO no esta definido' };
  const nombreBaseDatos = `${configuracion.baseDatos || 'incidentes'}_prueba_${process.pid}_${randomBytes(3).toString('hex')}`;
  let conexionAdministracion;
  try {
    conexionAdministracion = await abrirConexion(configuracion, { conBaseDatos: false });
    await conexionAdministracion.query(`CREATE DATABASE \`${nombreBaseDatos}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
  } catch (error) {
    if (conexionAdministracion) await conexionAdministracion.end();
    return { disponible: false, motivo: `MySQL no disponible: ${error.code || error.message}` };
  }
  const configuracionPrueba = { ...configuracion, baseDatos: nombreBaseDatos };
  const conexion = await abrirConexion(configuracionPrueba, { multiplesSentencias: true });
  if (aplicarModelo) await aplicarMigraciones({ conexion, carpetaMigraciones });
  return {
    disponible: true,
    conexion,
    configuracion: configuracionPrueba,
    nombreBaseDatos,
    async limpiar() {
      await conexion.end();
      await conexionAdministracion.query(`DROP DATABASE IF EXISTS \`${nombreBaseDatos}\``);
      await conexionAdministracion.end();
    },
  };
}
