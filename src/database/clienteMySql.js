import mysql from 'mysql2/promise';
import { traducirErrorBaseDatos } from '../adaptadores/salida/persistencia/mysql/traductorErroresMySql.js';

const HOSTS_LOCALES = new Set(['127.0.0.1', 'localhost', '::1']);

function crearEjecutor(origen, tiempoMaximoConsultaMilisegundos) {
  async function ejecutarSentencia(sentenciaSql, parametros = []) {
    try {
      const [resultado] = await origen.query({ sql: sentenciaSql, values: parametros, timeout: tiempoMaximoConsultaMilisegundos });
      return resultado;
    } catch (error) {
      throw traducirErrorBaseDatos(error);
    }
  }

  return {
    async consultar(sentenciaSql, parametros = []) {
      const resultado = await ejecutarSentencia(sentenciaSql, parametros);
      return Array.isArray(resultado) ? resultado : [];
    },
    async ejecutar(sentenciaSql, parametros = []) {
      const resultado = await ejecutarSentencia(sentenciaSql, parametros);
      return { filasAfectadas: resultado.affectedRows ?? 0, idInsertado: resultado.insertId ?? null };
    },
  };
}

export function crearClienteMySql(configuracionBaseDatos) {
  const pool = mysql.createPool({
    host: configuracionBaseDatos.host,
    port: configuracionBaseDatos.puerto,
    user: configuracionBaseDatos.usuario,
    password: configuracionBaseDatos.clave,
    database: configuracionBaseDatos.baseDatos,
    connectionLimit: configuracionBaseDatos.conexionesMaximas,
    connectTimeout: configuracionBaseDatos.timeoutConexionMilisegundos,
    waitForConnections: true,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'Z',
    enableKeepAlive: true,
    allowPublicKeyRetrieval: HOSTS_LOCALES.has(configuracionBaseDatos.host),
  });
  const tiempoMaximoConsulta = configuracionBaseDatos.timeoutConsultaMilisegundos;
  const ejecutorDelPool = crearEjecutor(pool, tiempoMaximoConsulta);

  return {
    ...ejecutorDelPool,

    async ejecutarEnTransaccion(trabajo) {
      let conexion;
      let conexionDestruida = false;
      try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
      } catch (error) {
        if (conexion) conexion.release();
        throw traducirErrorBaseDatos(error);
      }
      try {
        const resultado = await trabajo(crearEjecutor(conexion, tiempoMaximoConsulta));
        await conexion.commit();
        return resultado;
      } catch (error) {
        try {
          await conexion.rollback();
        } catch (errorAlRevertir) {
          conexion.destroy();
          conexionDestruida = true;
          throw traducirErrorBaseDatos(error);
        }
        throw traducirErrorBaseDatos(error);
      } finally {
        if (!conexionDestruida) conexion.release();
      }
    },

    async verificarConexion() {
      const filas = await ejecutorDelPool.consultar('SELECT 1 AS conectado');
      return filas.length === 1 && Number(filas[0].conectado) === 1;
    },

    async cerrar() {
      await pool.end();
    },
  };
}
