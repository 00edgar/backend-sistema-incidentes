import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ErrorDeValidacion } from '../../src/models/errores.js';
import {
  esquemaCalificarRespuestaAsistente,
  esquemaCrearIncidente,
  esquemaFiltrosIndicadores,
  esquemaSolicitarIndexacion,
} from '../../src/utils/esquemas.js';
import {
  entero, fecha, listaDe, opcion, texto, validar,
} from '../../src/utils/validador.js';

function detallesDe(funcion) {
  try {
    funcion();
  } catch (error) {
    assert.ok(error instanceof ErrorDeValidacion);
    assert.equal(error.codigoHttp, 400);
    assert.equal(error.codigoError, 'VALIDACION_FALLIDA');
    return error.detalles;
  }
  assert.fail('Se esperaba un error de validacion');
}

describe('validar', () => {
  test('convierte textos numericos, recorta espacios y descarta campos desconocidos', () => {
    const resultado = validar(
      { id: '12', nombre: '  Ana  ', sobrante: 1 },
      { id: entero({ positivo: true }), nombre: texto() },
    );
    assert.deepEqual(resultado, { id: 12, nombre: 'Ana' });
  });

  test('conserva los demas campos cuando se indica', () => {
    assert.deepEqual(validar({ a: 1 }, {}, { conservarOtros: true }), { a: 1 });
  });

  test('acumula un detalle por campo invalido', () => {
    const detalles = detallesDe(() => validar({ id: '-3' }, { id: entero({ positivo: true }), nombre: texto() }));
    assert.deepEqual(detalles.map((detalle) => detalle.campo), ['id', 'nombre']);
    assert.ok(detalles.every((detalle) => detalle.mensaje.length > 0));
  });

  test('un cuerpo ausente se trata como objeto vacio', () => {
    const detalles = detallesDe(() => validar(undefined, { nombre: texto() }));
    assert.equal(detalles[0].campo, 'nombre');
  });
});

describe('reglas de campo', () => {
  test('entero rechaza decimales, texto y vacios', () => {
    for (const valor of [1.5, 'abc', '', {}, true]) {
      assert.ok(detallesDe(() => validar({ n: valor }, { n: entero() })).length > 0, String(valor));
    }
    assert.deepEqual(validar({ n: '7' }, { n: entero() }), { n: 7 });
  });

  test('entero sin conversion rechaza cadenas', () => {
    assert.ok(detallesDe(() => validar({ n: '3' }, { n: entero({ convertir: false }) })).length > 0);
  });

  test('texto exige tipo, minimo y maximo', () => {
    assert.ok(detallesDe(() => validar({ t: 5 }, { t: texto() })).length > 0);
    assert.ok(detallesDe(() => validar({ t: '   ' }, { t: texto() })).length > 0);
    assert.ok(detallesDe(() => validar({ t: 'abcd' }, { t: texto({ maximo: 3 }) })).length > 0);
    assert.deepEqual(validar({}, { t: texto({ obligatorio: false }) }), {});
  });

  test('opcion acepta solo valores permitidos y puede ignorar mayusculas', () => {
    assert.ok(detallesDe(() => validar({ o: 'x' }, { o: opcion(['A', 'B']) })).length > 0);
    assert.deepEqual(validar({ o: 'b' }, { o: opcion(['A', 'B'], { ignorarMayusculas: true }) }), { o: 'B' });
  });

  test('fecha valida el formato y el calendario', () => {
    assert.deepEqual(validar({ f: '2026-02-28' }, { f: fecha() }), { f: '2026-02-28' });
    for (const valor of ['2026-02-30', '28/02/2026', '2026-13-01', 20260228]) {
      assert.ok(detallesDe(() => validar({ f: valor }, { f: fecha() })).length > 0, String(valor));
    }
  });

  test('listaDe valida cada elemento y el maximo', () => {
    assert.deepEqual(validar({ l: ['1', 2] }, { l: listaDe(entero({ positivo: true })) }), { l: [1, 2] });
    assert.ok(detallesDe(() => validar({ l: [1, 'x'] }, { l: listaDe(entero()) })).length > 0);
    assert.ok(detallesDe(() => validar({ l: [1, 2, 3] }, { l: listaDe(entero(), { maximo: 2 }) })).length > 0);
    assert.ok(detallesDe(() => validar({ l: 5 }, { l: listaDe(entero()) })).length > 0);
  });
});

describe('esquemas del sistema', () => {
  test('crear incidente exige todos los campos y una prioridad valida', () => {
    const valido = { titulo: ' Falla ', descripcion: 'x', idCategoria: '2', prioridad: 'Alta', idUsuarioResponsable: 1 };
    assert.deepEqual(esquemaCrearIncidente.body(valido), { titulo: 'Falla', descripcion: 'x', idCategoria: 2, prioridad: 'Alta', idUsuarioResponsable: 1 });
    assert.equal(detallesDe(() => esquemaCrearIncidente.body({})).length, 5);
    assert.ok(detallesDe(() => esquemaCrearIncidente.body({ ...valido, prioridad: 'Urgente' })).length > 0);
  });

  test('solicitar indexacion exige ids salvo en indexarTodos', () => {
    assert.deepEqual(esquemaSolicitarIndexacion.body({ modo: 'indexarTodos' }), { modo: 'indexarTodos' });
    assert.ok(detallesDe(() => esquemaSolicitarIndexacion.body({ modo: 'indexarSeleccionados' })).length > 0);
    assert.ok(detallesDe(() => esquemaSolicitarIndexacion.body({ modo: 'indexarSeleccionados', idsArticulos: [] })).length > 0);
  });

  test('calificar acepta enteros de 1 a 5 y comentario de hasta 500 caracteres', () => {
    assert.deepEqual(esquemaCalificarRespuestaAsistente.body({ puntuacion: 5 }), { puntuacion: 5 });
    for (const puntuacion of [0, 6, 2.5, '3', null, undefined]) {
      assert.ok(detallesDe(() => esquemaCalificarRespuestaAsistente.body({ puntuacion })).length > 0, String(puntuacion));
    }
    assert.ok(detallesDe(() => esquemaCalificarRespuestaAsistente.body({ puntuacion: 3, comentario: 'a'.repeat(501) })).length > 0);
  });

  test('filtros de indicadores validan fechas, rango, prioridad y agrupacion', () => {
    assert.deepEqual(
      esquemaFiltrosIndicadores.query({ fechaInicio: '2026-01-01', fechaFin: '2026-01-31', prioridad: 'alta', agrupacion: 'semana', categoriaId: '3' }),
      { fechaInicio: '2026-01-01', fechaFin: '2026-01-31', categoriaId: 3, prioridad: 'Alta', agrupacion: 'semana' },
    );
    assert.ok(detallesDe(() => esquemaFiltrosIndicadores.query({ fechaInicio: '2026-02-01', fechaFin: '2026-01-01' })).length > 0);
    assert.ok(detallesDe(() => esquemaFiltrosIndicadores.query({ agrupacion: 'mes' })).length > 0);
    assert.ok(detallesDe(() => esquemaFiltrosIndicadores.query({ prioridad: 'Urgente' })).length > 0);
  });
});
