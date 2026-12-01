import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { levantarAplicacionDePrueba } from '../ayudantes/aplicacionDePrueba.js';

let aplicacion;

before(async () => {
  aplicacion = await levantarAplicacionDePrueba();
});

after(async () => {
  if (aplicacion?.disponible) await aplicacion.cerrar();
});

const incidenteValido = {
  titulo: 'Impresora sin conexion',
  descripcion: 'La impresora del piso dos no responde',
  idCategoria: 2,
  prioridad: 'Alta',
  idUsuarioResponsable: 1,
};

async function crearIncidente(datos = incidenteValido) {
  const respuesta = await aplicacion.solicitar('POST', '/incidentes', datos);
  assert.equal(respuesta.estado, 201);
  return respuesta.cuerpo;
}

test('registra un incidente en estado Abierto y lo consulta por id', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const creado = await crearIncidente();
  assert.equal(creado.estado, 'Abierto');
  assert.equal(creado.fechaCierre, null);
  assert.equal(creado.titulo, incidenteValido.titulo);
  const consultado = await aplicacion.solicitar('GET', `/incidentes/${creado.id}`);
  assert.equal(consultado.estado, 200);
  assert.equal(consultado.cuerpo.id, creado.id);
});

test('rechaza datos invalidos con 400 y detalle por campo', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const respuesta = await aplicacion.solicitar('POST', '/incidentes', { titulo: '', prioridad: 'Urgente' });
  assert.equal(respuesta.estado, 400);
  const campos = respuesta.cuerpo.error.detalles.map((detalle) => detalle.campo);
  for (const campo of ['titulo', 'descripcion', 'idCategoria', 'prioridad', 'idUsuarioResponsable']) {
    assert.ok(campos.includes(campo), campo);
  }
});

test('responde 404 si la categoria o el responsable no existen', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  assert.equal((await aplicacion.solicitar('POST', '/incidentes', { ...incidenteValido, idCategoria: 9999 })).estado, 404);
  assert.equal((await aplicacion.solicitar('POST', '/incidentes', { ...incidenteValido, idUsuarioResponsable: 9999 })).estado, 404);
});

test('lista los 150 incidentes historicos y aplica los filtros', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const todos = await aplicacion.solicitar('GET', '/incidentes');
  assert.equal(todos.estado, 200);
  assert.ok(todos.cuerpo.length >= 150);
  const criticos = await aplicacion.solicitar('GET', '/incidentes?prioridad=Critica&estado=Abierto');
  assert.ok(criticos.cuerpo.length > 0);
  assert.ok(criticos.cuerpo.every((incidente) => incidente.prioridad === 'Critica' && incidente.estado === 'Abierto'));
  const porCategoria = await aplicacion.solicitar('GET', '/incidentes?idCategoria=1');
  assert.ok(porCategoria.cuerpo.every((incidente) => incidente.idCategoria === 1));
  const porFecha = await aplicacion.solicitar('GET', '/incidentes?fechaDesde=2026-09-01&fechaHasta=2026-09-30');
  assert.ok(porFecha.cuerpo.length > 0);
  assert.ok(porFecha.cuerpo.every((incidente) => String(incidente.fechaCreacion).startsWith('2026-09')));
});

test('rechaza filtros invalidos con 400', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes?prioridad=Urgente')).estado, 400);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes?fechaDesde=2026-13-01')).estado, 400);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes?fechaDesde=2026-10-01&fechaHasta=2026-09-01')).estado, 400);
});

test('responde 404 al consultar un incidente inexistente y 400 con id invalido', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes/999999')).estado, 404);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes/abc')).estado, 400);
});

test('recorre el ciclo de estados permitido y registra la fecha de cierre', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const { id } = await crearIncidente();
  const enProgreso = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' });
  assert.equal(enProgreso.estado, 200);
  assert.equal(enProgreso.cuerpo.fechaCierre, null);
  const resuelto = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Resuelto' });
  assert.equal(resuelto.cuerpo.estado, 'Resuelto');
  assert.notEqual(resuelto.cuerpo.fechaCierre, null);
  const reabierto = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' });
  assert.equal(reabierto.cuerpo.fechaCierre, null);
  await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Resuelto' });
  const cerrado = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Cerrado' });
  assert.equal(cerrado.cuerpo.estado, 'Cerrado');
  assert.notEqual(cerrado.cuerpo.fechaCierre, null);
});

test('rechaza transiciones no permitidas con 409', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const { id } = await crearIncidente();
  const saltoDirecto = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Cerrado' });
  assert.equal(saltoDirecto.estado, 409);
  assert.equal(saltoDirecto.cuerpo.error.codigo, 'REGLA_DE_NEGOCIO');
  const mismoEstado = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Abierto' });
  assert.equal(mismoEstado.estado, 409);
  await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' });
  await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Resuelto' });
  await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Cerrado' });
  const desdeCerrado = await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' });
  assert.equal(desdeCerrado.estado, 409);
});

test('valida el estado solicitado y la existencia del incidente', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const { id } = await crearIncidente();
  assert.equal((await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'Inexistente' })).estado, 400);
  assert.equal((await aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, {})).estado, 400);
  assert.equal((await aplicacion.solicitar('PATCH', '/incidentes/999999/estado', { estado: 'En progreso' })).estado, 404);
});

test('dos cambios simultaneos de estado dejan un solo ganador', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const { id } = await crearIncidente();
  const resultados = await Promise.all([
    aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' }),
    aplicacion.solicitar('PATCH', `/incidentes/${id}/estado`, { estado: 'En progreso' }),
  ]);
  assert.deepEqual(resultados.map((resultado) => resultado.estado).sort(), [200, 409]);
});
