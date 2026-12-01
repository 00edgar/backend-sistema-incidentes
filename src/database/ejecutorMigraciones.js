import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const PATRON_ARCHIVO_MIGRACION = /^(\d{3})_[A-Za-z0-9]+\.sql$/;
const NOMBRE_BLOQUEO = 'migraciones_sistema_incidentes';
const SEGUNDOS_ESPERA_BLOQUEO = 15;

export class ErrorMigracion extends Error {
  constructor(mensaje, { codigo = 'ERROR_MIGRACION', migracion = null } = {}) {
    super(mensaje);
    this.name = 'ErrorMigracion';
    this.codigo = codigo;
    this.migracion = migracion;
  }
}

export function calcularChecksum(contenido) {
  return createHash('sha256').update(contenido.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}

export async function leerMigracionesDeCarpeta(carpetaMigraciones) {
  const nombres = (await readdir(carpetaMigraciones)).filter((nombre) => nombre.endsWith('.sql')).sort();
  const migraciones = [];
  const numerosVistos = new Set();
  for (const nombre of nombres) {
    const coincidencia = PATRON_ARCHIVO_MIGRACION.exec(nombre);
    if (!coincidencia) {
      throw new ErrorMigracion(`El nombre ${nombre} no cumple el formato NNN_nombreEnCamelCase.sql`, { codigo: 'NOMBRE_INVALIDO', migracion: nombre });
    }
    if (numerosVistos.has(coincidencia[1])) {
      throw new ErrorMigracion(`El numero ${coincidencia[1]} esta repetido`, { codigo: 'NUMERO_REPETIDO', migracion: nombre });
    }
    numerosVistos.add(coincidencia[1]);
    const contenido = await readFile(path.join(carpetaMigraciones, nombre), 'utf8');
    migraciones.push({ nombre, contenido, checksum: calcularChecksum(contenido) });
  }
  return migraciones;
}

async function asegurarTablaDeRegistro(conexion) {
  await conexion.query(`
    CREATE TABLE IF NOT EXISTS registro_migraciones (
      nombre VARCHAR(190) NOT NULL,
      checksum CHAR(64) NOT NULL,
      aplicadaEn DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      duracionMilisegundos INT UNSIGNED NOT NULL,
      CONSTRAINT pk_registro_migraciones PRIMARY KEY (nombre)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);
}

async function leerMigracionesAplicadas(conexion) {
  const [filas] = await conexion.query('SELECT nombre, checksum, aplicadaEn FROM registro_migraciones ORDER BY nombre');
  return new Map(filas.map((fila) => [fila.nombre, fila]));
}

async function tomarBloqueo(conexion) {
  const [[resultado]] = await conexion.query('SELECT GET_LOCK(?, ?) AS obtenido', [NOMBRE_BLOQUEO, SEGUNDOS_ESPERA_BLOQUEO]);
  if (Number(resultado.obtenido) !== 1) {
    throw new ErrorMigracion('Otra ejecucion de migraciones esta en curso', { codigo: 'BLOQUEO_NO_OBTENIDO' });
  }
}

async function liberarBloqueo(conexion) {
  await conexion.query('SELECT RELEASE_LOCK(?)', [NOMBRE_BLOQUEO]);
}

export async function consultarEstadoMigraciones({ conexion, carpetaMigraciones }) {
  await asegurarTablaDeRegistro(conexion);
  const migraciones = await leerMigracionesDeCarpeta(carpetaMigraciones);
  const aplicadas = await leerMigracionesAplicadas(conexion);
  return migraciones.map((migracion) => {
    const registro = aplicadas.get(migracion.nombre);
    if (!registro) return { nombre: migracion.nombre, estado: 'Pendiente' };
    if (registro.checksum !== migracion.checksum) return { nombre: migracion.nombre, estado: 'Modificada' };
    return { nombre: migracion.nombre, estado: 'Aplicada' };
  });
}

export async function aplicarMigraciones({ conexion, carpetaMigraciones }) {
  await tomarBloqueo(conexion);
  try {
    await asegurarTablaDeRegistro(conexion);
    const migraciones = await leerMigracionesDeCarpeta(carpetaMigraciones);
    const aplicadasPrevias = await leerMigracionesAplicadas(conexion);

    for (const migracion of migraciones) {
      const registro = aplicadasPrevias.get(migracion.nombre);
      if (registro && registro.checksum !== migracion.checksum) {
        throw new ErrorMigracion(
          `La migracion ${migracion.nombre} ya estaba aplicada y su contenido cambio. Crear una migracion nueva en lugar de editarla.`,
          { codigo: 'CHECKSUM_DISTINTO', migracion: migracion.nombre },
        );
      }
    }

    const aplicadasAhora = [];
    const omitidas = [];
    for (const migracion of migraciones) {
      if (aplicadasPrevias.has(migracion.nombre)) {
        omitidas.push(migracion.nombre);
        continue;
      }
      const inicio = Date.now();
      try {
        await conexion.query(migracion.contenido);
      } catch (error) {
        throw new ErrorMigracion(`Fallo la migracion ${migracion.nombre}: ${error.message}`, { codigo: 'FALLO_SQL', migracion: migracion.nombre });
      }
      await conexion.query(
        'INSERT INTO registro_migraciones (nombre, checksum, duracionMilisegundos) VALUES (?, ?, ?)',
        [migracion.nombre, migracion.checksum, Date.now() - inicio],
      );
      aplicadasAhora.push(migracion.nombre);
    }
    return { aplicadas: aplicadasAhora, omitidas };
  } finally {
    await liberarBloqueo(conexion);
  }
}
