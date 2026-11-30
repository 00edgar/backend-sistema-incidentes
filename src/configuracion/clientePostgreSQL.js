import pg from 'pg';
import { traducirErrorPostgreSQL } from '../adaptadores/salida/persistencia/postgresql/traducirErrorPostgreSQL.js';

const identificadorTipoTimestampSinZona = 1114;

const analizadorTimestampUtc = (valorTexto) => new Date(`${valorTexto.replace(' ', 'T')}Z`);

const tiposUtc = {
  getTypeParser(identificadorTipo, formato) {
    if (identificadorTipo === identificadorTipoTimestampSinZona) return analizadorTimestampUtc;
    return pg.types.getTypeParser(identificadorTipo, formato);
  },
};

const patronNombreEsquema = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;

export function separarEsquemaDeUrl(urlBaseDatos) {
  const url = new URL(urlBaseDatos);
  const esquema = url.searchParams.get('schema') || 'public';
  url.searchParams.delete('schema');
  if (!patronNombreEsquema.test(esquema)) {
    throw new Error(`Nombre de esquema no valido: ${esquema}`);
  }
  return { urlConexion: url.toString(), esquema };
}

export function convertirParametros(parametros) {
  return parametros.map((parametro) => (parametro instanceof Date ? parametro.toISOString() : parametro));
}

export function crearClientePostgreSQL(configuracionBaseDatos) {
  let pool = null;

  function obtenerPool() {
    if (pool) return pool;
    if (!configuracionBaseDatos.url) {
      throw traducirErrorPostgreSQL(Object.assign(new Error('DATABASE_URL no esta definida'), { code: 'ECONNREFUSED' }));
    }
    const { urlConexion, esquema } = separarEsquemaDeUrl(configuracionBaseDatos.url);
    pool = new pg.Pool({
      connectionString: urlConexion,
      max: configuracionBaseDatos.conexionesMaximas,
      connectionTimeoutMillis: configuracionBaseDatos.timeoutConexionMilisegundos,
      statement_timeout: configuracionBaseDatos.timeoutConsultaMilisegundos,
      options: `-c search_path=${esquema} -c timezone=UTC`,
      types: tiposUtc,
    });
    pool.on('error', (error) => console.error('Error en una conexion inactiva de PostgreSQL:', error.message));
    return pool;
  }

  async function consultar(texto, parametros = []) {
    try {
      return await obtenerPool().query(texto, convertirParametros(parametros));
    } catch (error) {
      throw traducirErrorPostgreSQL(error);
    }
  }

  async function ejecutarEnTransaccion(trabajo) {
    let conexion;
    try {
      conexion = await obtenerPool().connect();
    } catch (error) {
      throw traducirErrorPostgreSQL(error);
    }
    const consultarEnTransaccion = (texto, parametros = []) => conexion.query(texto, convertirParametros(parametros));
    try {
      await conexion.query('BEGIN');
      const resultado = await trabajo(consultarEnTransaccion);
      await conexion.query('COMMIT');
      return resultado;
    } catch (error) {
      await conexion.query('ROLLBACK').catch(() => {});
      throw traducirErrorPostgreSQL(error);
    } finally {
      conexion.release();
    }
  }

  async function cerrar() {
    if (!pool) return;
    const poolActual = pool;
    pool = null;
    await poolActual.end();
  }

  return { consultar, ejecutarEnTransaccion, cerrar };
}
