import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const carpetaMigraciones = new URL('../../src/database/migraciones/', import.meta.url);
const archivoDiagrama = new URL('../../docs/baseDatos/diagramas/diagramaEntidadRelacion.mmd', import.meta.url);
const palabrasReservadasDeRestriccion = new Set(['CONSTRAINT', 'INDEX', 'PRIMARY', 'UNIQUE', 'KEY', 'FOREIGN']);

function leerTablasDeMigraciones() {
  const tablas = {};
  const archivos = readdirSync(carpetaMigraciones).filter((nombre) => nombre.endsWith('.sql')).sort();
  for (const archivo of archivos) {
    const contenido = readFileSync(new URL(archivo, carpetaMigraciones), 'utf8');
    for (const coincidencia of contenido.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(\n([\s\S]*?)\n\) ENGINE/g)) {
      const columnas = coincidencia[2]
        .split('\n')
        .map((linea) => linea.trim().split(/\s+/)[0])
        .filter((primeraPalabra) => primeraPalabra && !palabrasReservadasDeRestriccion.has(primeraPalabra));
      tablas[coincidencia[1]] = columnas;
    }
  }
  return tablas;
}

function leerTablasDelDiagrama() {
  const contenido = readFileSync(archivoDiagrama, 'utf8');
  const tablas = {};
  for (const coincidencia of contenido.matchAll(/^ {2}(\w+) \{\n([\s\S]*?)^ {2}\}/gm)) {
    tablas[coincidencia[1]] = coincidencia[2]
      .trim()
      .split('\n')
      .map((linea) => linea.trim().split(/\s+/)[1]);
  }
  return tablas;
}

describe('diagrama entidad-relacion', () => {
  const tablasMigraciones = leerTablasDeMigraciones();
  const tablasDiagrama = leerTablasDelDiagrama();

  test('muestra las mismas tablas que las migraciones', () => {
    assert.deepEqual(Object.keys(tablasDiagrama).sort(), Object.keys(tablasMigraciones).sort());
  });

  test('muestra las mismas columnas, en el mismo orden, que las migraciones', () => {
    for (const [tabla, columnas] of Object.entries(tablasMigraciones)) {
      assert.deepEqual(tablasDiagrama[tabla], columnas, `columnas de ${tabla}`);
    }
  });
});
