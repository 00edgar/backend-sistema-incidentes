import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { levantarAplicacionDePrueba } from '../ayudantes/aplicacionDePrueba.js';

let aplicacion;
let servidorFalso;
let comportamiento;
let solicitudesRecibidas;
let idsElegibles;

before(async () => {
  servidorFalso = http.createServer((req, res) => {
    let texto = '';
    req.on('data', (fragmento) => { texto += fragmento; });
    req.on('end', () => {
      solicitudesRecibidas.push({ cabeceras: req.headers, cuerpo: JSON.parse(texto) });
      comportamiento(res);
    });
  });
  await new Promise((resolver) => servidorFalso.listen(0, '127.0.0.1', resolver));
  const puerto = servidorFalso.address().port;
  aplicacion = await levantarAplicacionDePrueba({
    configuracionN8n: { urlWebhookAsistenteRag: `http://127.0.0.1:${puerto}/webhook/asistencia-rag`, timeoutMilisegundos: 800 },
  });
  if (aplicacion.disponible) {
    const [filas] = await aplicacion.conexion.query("SELECT id FROM articulos_conocimiento WHERE estado = 'Activo' AND verificado = 1 ORDER BY id LIMIT 4");
    idsElegibles = filas.map((fila) => Number(fila.id));
  }
});

after(async () => {
  await new Promise((resolver) => servidorFalso.close(resolver));
  if (aplicacion?.disponible) await aplicacion.cerrar();
});

function responderJson(res, codigo, cuerpo) {
  res.writeHead(codigo, { 'content-type': 'application/json' });
  res.end(JSON.stringify(cuerpo));
}

function respuestaRespondida(ids, similitud = 0.8) {
  return {
    estado: 'Respondida',
    solucionSugerida: 'Reiniciar el servicio y limpiar la cache.',
    pasos: ['Cerrar la aplicacion', 'Limpiar la cache', 'Abrir de nuevo'],
    fuentes: ids.map((idArticulo, posicion) => ({ idArticulo, titulo: `Articulo ${idArticulo}`, similitud: similitud - posicion * 0.01 })),
  };
}

async function estadoDeConsulta(idConsulta) {
  const [filas] = await aplicacion.conexion.query('SELECT estado FROM consultas_asistente WHERE id = ?', [idConsulta]);
  return filas[0]?.estado;
}

test('crea la consulta, llama al flujo con el token y guarda respuesta, fuentes y estado', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  solicitudesRecibidas = [];
  comportamiento = (res) => responderJson(res, 200, respuestaRespondida(idsElegibles.slice(0, 3)));
  const respuesta = await aplicacion.solicitar('POST', '/incidentes/1/asistencias', { pregunta: 'El equipo esta muy lento' });
  assert.equal(respuesta.estado, 201);
  assert.equal(respuesta.cuerpo.estado, 'Respondida');
  assert.equal(respuesta.cuerpo.respuesta.pasos.length, 3);
  assert.equal(respuesta.cuerpo.fuentes.length, 3);
  assert.equal(solicitudesRecibidas.length, 1);
  assert.equal(solicitudesRecibidas[0].cabeceras['x-token-secreto'], 'secreto-de-prueba');
  assert.equal(solicitudesRecibidas[0].cuerpo.idConsulta, respuesta.cuerpo.idConsulta);
  assert.equal(solicitudesRecibidas[0].cuerpo.limiteResultados, 5);
  assert.equal(await estadoDeConsulta(respuesta.cuerpo.idConsulta), 'Respondida');
  const [fuentes] = await aplicacion.conexion.query(
    'SELECT COUNT(*) AS total FROM fuentes_respuesta WHERE idRespuesta = ?',
    [respuesta.cuerpo.respuesta.id],
  );
  assert.equal(Number(fuentes[0].total), 3);
});

test('el historial muestra la consulta respondida y permite calificarla una sola vez', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  comportamiento = (res) => responderJson(res, 200, respuestaRespondida(idsElegibles.slice(0, 3)));
  const creada = await aplicacion.solicitar('POST', '/incidentes/2/asistencias', { pregunta: 'No abre el correo' });
  const historial = await aplicacion.solicitar('GET', '/incidentes/2/asistencias');
  assert.equal(historial.estado, 200);
  assert.equal(historial.cuerpo[0].id, creada.cuerpo.idConsulta);
  assert.equal(historial.cuerpo[0].respuesta.fuentes.length, 3);
  assert.equal(historial.cuerpo[0].respuesta.calificacion, null);
  const idRespuesta = creada.cuerpo.respuesta.id;
  const calificada = await aplicacion.solicitar('POST', `/respuestas/${idRespuesta}/calificaciones`, { puntuacion: 4, comentario: 'Util' });
  assert.equal(calificada.estado, 201);
  assert.equal((await aplicacion.solicitar('POST', `/respuestas/${idRespuesta}/calificaciones`, { puntuacion: 5 })).estado, 409);
  assert.equal((await aplicacion.solicitar('POST', `/respuestas/${idRespuesta}/calificaciones`, { puntuacion: 9 })).estado, 400);
  assert.equal((await aplicacion.solicitar('POST', '/respuestas/999999/calificaciones', { puntuacion: 3 })).estado, 404);
  const despues = await aplicacion.solicitar('GET', '/incidentes/2/asistencias');
  assert.equal(despues.cuerpo[0].respuesta.calificacion.puntuacion, 4);
});

test('descarta fuentes inactivas o no verificadas y responde Sin resultados si no alcanzan el minimo', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  const [filas] = await aplicacion.conexion.query("SELECT id FROM articulos_conocimiento WHERE verificado = 0 ORDER BY id LIMIT 2");
  const noElegibles = filas.map((fila) => Number(fila.id));
  assert.equal(noElegibles.length, 2);
  comportamiento = (res) => responderJson(res, 200, respuestaRespondida([idsElegibles[0], ...noElegibles]));
  const respuesta = await aplicacion.solicitar('POST', '/incidentes/3/asistencias', { pregunta: 'Falla la VPN' });
  assert.equal(respuesta.estado, 201);
  assert.equal(respuesta.cuerpo.estado, 'Sin resultados');
  assert.equal(respuesta.cuerpo.respuesta, null);
  assert.equal(await estadoDeConsulta(respuesta.cuerpo.idConsulta), 'Sin resultados');
  const [respuestas] = await aplicacion.conexion.query('SELECT COUNT(*) AS total FROM respuestas_asistente WHERE idConsulta = ?', [respuesta.cuerpo.idConsulta]);
  assert.equal(Number(respuestas[0].total), 0);
});

test('propaga Sin resultados del flujo sin guardar respuesta', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  comportamiento = (res) => responderJson(res, 200, { estado: 'Sin resultados', mensaje: 'No hay informacion suficiente' });
  const respuesta = await aplicacion.solicitar('POST', '/incidentes/4/asistencias', { pregunta: 'Algo desconocido' });
  assert.equal(respuesta.estado, 201);
  assert.equal(respuesta.cuerpo.estado, 'Sin resultados');
  assert.equal(await estadoDeConsulta(respuesta.cuerpo.idConsulta), 'Sin resultados');
});

test('un fallo del flujo responde 502 y deja la consulta en estado Error', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  comportamiento = (res) => responderJson(res, 502, { estado: 'Error', mensaje: 'El modelo de generacion no esta disponible' });
  const respuesta = await aplicacion.solicitar('POST', '/incidentes/5/asistencias', { pregunta: 'Pantalla en negro' });
  assert.equal(respuesta.estado, 502);
  assert.equal(respuesta.cuerpo.error.codigo, 'SERVICIO_EXTERNO');
  const [filas] = await aplicacion.conexion.query("SELECT estado FROM consultas_asistente WHERE idIncidente = 5 ORDER BY id DESC LIMIT 1");
  assert.equal(filas[0].estado, 'Error');
});

test('una respuesta con formato inesperado o un tiempo agotado responden 502', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  comportamiento = (res) => responderJson(res, 200, { estado: 'Respondida', solucionSugerida: '', pasos: [], fuentes: [] });
  assert.equal((await aplicacion.solicitar('POST', '/incidentes/6/asistencias', { pregunta: 'Prueba' })).estado, 502);
  comportamiento = () => {};
  const agotada = await aplicacion.solicitar('POST', '/incidentes/6/asistencias', { pregunta: 'Prueba' });
  assert.equal(agotada.estado, 502);
  assert.match(agotada.cuerpo.error.mensaje, /a tiempo/);
});

test('valida la pregunta y la existencia del incidente', async (contexto) => {
  if (!aplicacion.disponible) return contexto.skip(aplicacion.motivo);
  solicitudesRecibidas = [];
  assert.equal((await aplicacion.solicitar('POST', '/incidentes/1/asistencias', { pregunta: '   ' })).estado, 400);
  assert.equal((await aplicacion.solicitar('POST', '/incidentes/1/asistencias', {})).estado, 400);
  assert.equal((await aplicacion.solicitar('POST', '/incidentes/999999/asistencias', { pregunta: 'Hola' })).estado, 404);
  assert.equal((await aplicacion.solicitar('GET', '/incidentes/999999/asistencias')).estado, 404);
  assert.equal(solicitudesRecibidas.length, 0);
});
