import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cargarDatosIniciales } from '../../src/commands/cargarDatosIniciales.js';
import { prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePruebaModelo.js';

let entorno;

before(async () => {
  entorno = await prepararBaseDatosDePrueba();
});

after(async () => {
  if (entorno?.disponible) await entorno.limpiar();
});

async function contar(tabla) {
  const [filas] = await entorno.conexion.query(`SELECT COUNT(*) AS total FROM ${tabla}`);
  return Number(filas[0].total);
}

test('la carga inicial deja 5 categorias, 10 usuarios, 25 articulos y 150 incidentes', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);
  const cumple = await cargarDatosIniciales({ conexion: entorno.conexion, registrar: () => {} });
  assert.equal(cumple, true);
  assert.equal(await contar('categorias'), 5);
  assert.equal(await contar('usuarios'), 10);
  assert.equal(await contar('articulos_conocimiento'), 25);
  assert.equal(await contar('incidentes'), 150);
});

test('repetir la carga no duplica registros', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);
  await cargarDatosIniciales({ conexion: entorno.conexion, registrar: () => {} });
  assert.equal(await contar('incidentes'), 150);
  assert.equal(await contar('articulos_conocimiento'), 25);
});

test('los incidentes cerrados o resueltos tienen fecha de cierre posterior a la creacion', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);
  const [filas] = await entorno.conexion.query(
    `SELECT COUNT(*) AS total FROM incidentes
     WHERE estado IN ('Resuelto', 'Cerrado') AND (fechaCierre IS NULL OR fechaCierre < fechaCreacion)`,
  );
  assert.equal(Number(filas[0].total), 0);
});
