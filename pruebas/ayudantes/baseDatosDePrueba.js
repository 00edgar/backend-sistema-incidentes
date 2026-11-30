import { randomBytes } from 'node:crypto';
import mysql from 'mysql2/promise';
import { cargarConfiguracion } from '../../src/configuracion/variablesEntorno.js';

export async function prepararBaseDatosDePrueba(sentenciasDeEsquema = []) {
  const configuracion = cargarConfiguracion(process.env).baseDatos;
  if (!configuracion.usuario) return { disponible: false, motivo: 'MYSQL_USUARIO no esta definido en .env' };
  const nombreBaseDatos = `${configuracion.baseDatos || 'incidentes'}_prueba_${process.pid}_${randomBytes(3).toString('hex')}`;
  let conexionAdministracion;
  try {
    conexionAdministracion = await mysql.createConnection({
      host: configuracion.host,
      port: configuracion.puerto,
      user: configuracion.usuario,
      password: configuracion.clave,
      multipleStatements: true,
      allowPublicKeyRetrieval: ['127.0.0.1', 'localhost'].includes(configuracion.host),
    });
    await conexionAdministracion.query(`CREATE DATABASE \`${nombreBaseDatos}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
    await conexionAdministracion.query(`USE \`${nombreBaseDatos}\``);
    for (const sentencia of sentenciasDeEsquema) await conexionAdministracion.query(sentencia);
  } catch (error) {
    if (conexionAdministracion) await conexionAdministracion.end();
    return { disponible: false, motivo: `MySQL no disponible: ${error.code || error.message}` };
  }
  return {
    disponible: true,
    configuracionBaseDatos: { ...configuracion, baseDatos: nombreBaseDatos },
    nombreBaseDatos,
    async limpiar() {
      await conexionAdministracion.query(`DROP DATABASE IF EXISTS \`${nombreBaseDatos}\``);
      await conexionAdministracion.end();
    },
  };
}

export const esquemaDePrueba = [
  `CREATE TABLE categorias_prueba (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(40) NOT NULL UNIQUE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE incidentes_prueba (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(60) NOT NULL,
    idCategoria INT UNSIGNED NOT NULL,
    puntuacion TINYINT UNSIGNED NULL,
    prioridad ENUM('Baja', 'Alta') NOT NULL DEFAULT 'Baja',
    creadoEn DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_incidentes_prueba_categoria FOREIGN KEY (idCategoria) REFERENCES categorias_prueba (id),
    CONSTRAINT ck_incidentes_prueba_puntuacion CHECK (puntuacion IS NULL OR puntuacion BETWEEN 1 AND 5)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];
