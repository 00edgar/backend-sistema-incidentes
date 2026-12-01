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

const articuloValido = {
  titulo: '[Software] Prueba de articulo',
  problema: 'Problema de prueba',
  sintomas: 'Sintomas de prueba',
  causa: 'Causa de prueba',
  solucion: 'Solucion de prueba',
};

test('lista los usuarios y las categorias del catalogo', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const usuarios = await aplicacion.solicitar('GET', '/usuarios');
  const categorias = await aplicacion.solicitar('GET', '/categorias');
  assert.equal(usuarios.estado, 200);
  assert.equal(usuarios.cuerpo.length, 10);
  assert.deepEqual(Object.keys(usuarios.cuerpo[0]).sort(), ['area', 'correo', 'id', 'nombre']);
  assert.equal(categorias.estado, 200);
  assert.equal(categorias.cuerpo.length, 5);
});

test('lista los articulos y filtra por estado y verificacion', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const todos = await aplicacion.solicitar('GET', '/articulos');
  assert.equal(todos.estado, 200);
  assert.equal(todos.cuerpo.length, 25);
  const filtrados = await aplicacion.solicitar('GET', '/articulos?estado=Activo&verificado=true');
  assert.ok(filtrados.cuerpo.length > 0);
  assert.ok(filtrados.cuerpo.every((articulo) => articulo.estado === 'Activo' && articulo.verificado === true));
  const porTexto = await aplicacion.solicitar('GET', '/articulos?texto=Windows');
  assert.ok(porTexto.cuerpo.length > 0);
});

test('rechaza filtros de articulos invalidos con 400', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  assert.equal((await aplicacion.solicitar('GET', '/articulos?estado=Otro')).estado, 400);
  assert.equal((await aplicacion.solicitar('GET', '/articulos?verificado=quizas')).estado, 400);
});

test('crea, edita, desactiva y reactiva un articulo', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const creado = await aplicacion.solicitar('POST', '/articulos', articuloValido);
  assert.equal(creado.estado, 201);
  assert.equal(creado.cuerpo.estado, 'Activo');
  assert.equal(creado.cuerpo.verificado, false);

  const editado = await aplicacion.solicitar('PUT', `/articulos/${creado.cuerpo.id}`, { ...articuloValido, titulo: '[Software] Titulo editado', verificado: true });
  assert.equal(editado.estado, 200);
  assert.equal(editado.cuerpo.titulo, '[Software] Titulo editado');
  assert.equal(editado.cuerpo.verificado, true);

  const inactivo = await aplicacion.solicitar('PATCH', `/articulos/${creado.cuerpo.id}/estado`, { estado: 'Inactivo' });
  assert.equal(inactivo.estado, 200);
  assert.equal(inactivo.cuerpo.estado, 'Inactivo');
  const activo = await aplicacion.solicitar('PATCH', `/articulos/${creado.cuerpo.id}/estado`, { estado: 'Activo' });
  assert.equal(activo.cuerpo.estado, 'Activo');
});

test('valida la creacion de articulos y responde 404 si no existe', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const sinTitulo = await aplicacion.solicitar('POST', '/articulos', { ...articuloValido, titulo: '  ' });
  assert.equal(sinTitulo.estado, 400);
  assert.equal(sinTitulo.cuerpo.error.codigo, 'VALIDACION_FALLIDA');
  assert.equal((await aplicacion.solicitar('POST', '/articulos', { ...articuloValido, estado: 'Borrado' })).estado, 400);
  assert.equal((await aplicacion.solicitar('PUT', '/articulos/999999', articuloValido)).estado, 404);
  assert.equal((await aplicacion.solicitar('PATCH', '/articulos/999999/estado', { estado: 'Activo' })).estado, 404);
  assert.equal((await aplicacion.solicitar('PATCH', '/articulos/abc/estado', { estado: 'Activo' })).estado, 400);
  assert.equal((await aplicacion.solicitar('POST', '/articulos', '{no es json')).estado, 400);
});
