import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { ControladorCalificaciones } from '../src/adaptadores/entrada/http/controladores/controladorCalificaciones.js';
import { ControladorHistorialAsistencias } from '../src/adaptadores/entrada/http/controladores/controladorHistorialAsistencias.js';
import { manejadorErrores, rutaNoEncontrada } from '../src/adaptadores/entrada/http/middlewares/manejadorErrores.js';
import { crearRutasCalificaciones } from '../src/adaptadores/entrada/http/rutas/rutasCalificaciones.js';
import { crearRutasHistorialAsistencias } from '../src/adaptadores/entrada/http/rutas/rutasHistorialAsistencias.js';
import { RepositorioCalificacionesMySql } from '../src/adaptadores/salida/persistencia/mysql/repositorioCalificacionesMySql.js';
import { RepositorioConsultasAsistenteMySql } from '../src/adaptadores/salida/persistencia/mysql/repositorioConsultasAsistenteMySql.js';
import { RepositorioIncidentesMySql } from '../src/adaptadores/salida/persistencia/mysql/repositorioIncidentesMySql.js';
import { CasoDeUsoCalificarRespuestaAsistente } from '../src/aplicacion/casosDeUso/asistenteInteligente/casoDeUsoCalificarRespuestaAsistente.js';
import { CasoDeUsoObtenerHistorialAsistencias } from '../src/aplicacion/casosDeUso/asistenteInteligente/casoDeUsoObtenerHistorialAsistencias.js';

const incidentesExistentes = new Set([1]);
const respuestasExistentes = new Set([101, 102, 103, 104, 105, 201]);
const calificacionesPorRespuesta = new Map();
const consultasSql = [];
let filasHistorial = [];
let idSiguienteCalificacion = 1;

const filasIncidentes = new Map([
  [1, {
    id: 1,
    titulo: 'Sin conexion',
    descripcion: 'No hay conexion a la red',
    idCategoria: 2,
    prioridad: 'Alta',
    estado: 'Resuelto',
    fechaCreacion: '2026-01-02T10:00:00.000Z',
    fechaCierre: '2026-01-02T12:00:00.000Z',
    idUsuarioResponsable: 3,
  }],
]);

async function consultarBase(sentenciaSql, parametros = []) {
  consultasSql.push({ sentenciaSql, parametros });
  if (sentenciaSql.includes('FROM incidentes')) {
    return incidentesExistentes.has(Number(parametros[0])) ? [filasIncidentes.get(Number(parametros[0]))] : [];
  }
  if (sentenciaSql.includes('FROM consultas_asistente')) return filasHistorial;
  if (sentenciaSql.includes('FROM respuestas_asistente')) {
    return respuestasExistentes.has(Number(parametros[0])) ? [{ id: Number(parametros[0]) }] : [];
  }
  if (sentenciaSql.includes('FROM calificaciones')) {
    if (sentenciaSql.includes('WHERE idRespuesta = ?')) {
      const calificacion = calificacionesPorRespuesta.get(Number(parametros[0]));
      return calificacion ? [calificacion] : [];
    }
    const calificacion = [...calificacionesPorRespuesta.values()].find((fila) => fila.id === Number(parametros[0]));
    return calificacion ? [calificacion] : [];
  }
  return [];
}

const clienteMySql = {
  consultar: consultarBase,
  async ejecutarEnTransaccion(trabajo) {
    const transaccion = {
      consultar: consultarBase,
      async ejecutar(sentenciaSql, parametros) {
        consultasSql.push({ sentenciaSql, parametros });
        const [idRespuesta, puntuacion, comentario] = parametros;
        const fila = {
          id: idSiguienteCalificacion,
          idRespuesta: Number(idRespuesta),
          puntuacion: Number(puntuacion),
          comentario,
        };
        idSiguienteCalificacion += 1;
        calificacionesPorRespuesta.set(Number(idRespuesta), fila);
        return { filasAfectadas: 1, idInsertado: fila.id };
      },
    };
    return trabajo(transaccion);
  },
};

const repositorioIncidentes = new RepositorioIncidentesMySql({ clienteMySql });
const repositorioConsultasAsistente = new RepositorioConsultasAsistenteMySql({ clienteMySql });
const repositorioCalificaciones = new RepositorioCalificacionesMySql({ clienteMySql });
const controladorHistorialAsistencias = new ControladorHistorialAsistencias({
  obtenerHistorialAsistencias: new CasoDeUsoObtenerHistorialAsistencias({ repositorioIncidentes, repositorioConsultasAsistente }),
});
const controladorCalificaciones = new ControladorCalificaciones({
  calificarRespuestaAsistente: new CasoDeUsoCalificarRespuestaAsistente({ repositorioCalificaciones }),
});

const aplicacion = express();
aplicacion.use(express.json());
aplicacion.use('/api', crearRutasHistorialAsistencias({ controladorHistorialAsistencias }));
aplicacion.use('/api', crearRutasCalificaciones({ controladorCalificaciones }));
aplicacion.use(rutaNoEncontrada);
aplicacion.use(manejadorErrores);

let servidor;
let url;

before(async () => {
  servidor = await new Promise((resolver) => {
    const instancia = aplicacion.listen(0, () => resolver(instancia));
  });
  url = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(async () => {
  await new Promise((resolver, rechazar) => servidor.close((error) => (error ? rechazar(error) : resolver())));
});

async function obtener(ruta) {
  const respuesta = await fetch(`${url}${ruta}`);
  return { estado: respuesta.status, cuerpo: await respuesta.json() };
}

async function publicar(ruta, cuerpo) {
  const respuesta = await fetch(`${url}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  return { estado: respuesta.status, cuerpo: await respuesta.json() };
}

test('GET historial devuelve consultas recientes con respuesta, fuentes y calificacion', async () => {
  filasHistorial = [
    {
      consultaId: 20,
      idIncidente: 1,
      pregunta: 'Como restablezco la red?',
      fechaConsulta: '2026-01-02T12:00:00.000Z',
      estado: 'Respondida',
      respuestaId: 30,
      respuesta: 'Reinicie el equipo de red.',
      fechaRespuesta: '2026-01-02T12:01:00.000Z',
      fuenteId: 41,
      idArticulo: 8,
      tituloArticulo: 'Restablecer router',
      similitud: 0.87,
      calificacionId: 51,
      puntuacion: 5,
      comentario: 'Muy util',
    },
    {
      consultaId: 20,
      idIncidente: 1,
      pregunta: 'Como restablezco la red?',
      fechaConsulta: '2026-01-02T12:00:00.000Z',
      estado: 'Respondida',
      respuestaId: 30,
      respuesta: 'Reinicie el equipo de red.',
      fechaRespuesta: '2026-01-02T12:01:00.000Z',
      fuenteId: 42,
      idArticulo: 9,
      tituloArticulo: 'Revisar el cableado',
      similitud: 0.75,
      calificacionId: 51,
      puntuacion: 5,
      comentario: 'Muy util',
    },
    {
      consultaId: 19,
      idIncidente: 1,
      pregunta: 'Hay otra consulta?',
      fechaConsulta: '2026-01-01T10:00:00.000Z',
      estado: 'Sin resultados',
      respuestaId: null,
      respuesta: null,
      fechaRespuesta: null,
      fuenteId: null,
      idArticulo: null,
      tituloArticulo: null,
      similitud: null,
      calificacionId: null,
      puntuacion: null,
      comentario: null,
    },
  ];
  consultasSql.length = 0;
  const { estado, cuerpo } = await obtener('/incidentes/1/asistencias');
  assert.equal(estado, 200);
  assert.equal(cuerpo.length, 2);
  assert.equal(cuerpo[0].id, 20);
  assert.equal(cuerpo[0].respuesta.fuentes.length, 2);
  assert.deepEqual(cuerpo[0].respuesta.fuentes[0], {
    id: 41,
    idArticulo: 8,
    tituloArticulo: 'Restablecer router',
    similitud: 0.87,
    porcentajeSimilitud: 87,
  });
  assert.deepEqual(cuerpo[0].respuesta.calificacion, { id: 51, puntuacion: 5, comentario: 'Muy util' });
  assert.equal(cuerpo[1].respuesta, null);
  const consultaHistorial = consultasSql.find((consulta) => consulta.sentenciaSql.includes('FROM consultas_asistente'));
  assert.deepEqual(consultaHistorial.parametros, [1]);
  assert.match(consultaHistorial.sentenciaSql, /LEFT JOIN fuentes_respuesta/);
  assert.match(consultaHistorial.sentenciaSql, /ORDER BY consulta\.fecha DESC/);
});

test('GET historial devuelve lista vacia sin consultas y 404 para incidente inexistente', async () => {
  filasHistorial = [];
  const vacio = await obtener('/incidentes/1/asistencias');
  assert.deepEqual(vacio, { estado: 200, cuerpo: [] });
  const inexistente = await obtener('/incidentes/999/asistencias');
  assert.equal(inexistente.estado, 404);
  assert.match(inexistente.cuerpo.error.mensaje, /incidente.*no existe/i);
});

test('GET historial rechaza un identificador de incidente que no sea positivo', async () => {
  const { estado, cuerpo } = await obtener('/incidentes/0/asistencias');
  assert.equal(estado, 400);
  assert.ok(cuerpo.error.detalles.length > 0);
});

test('POST calificacion persiste puntuaciones enteras de uno a cinco', async () => {
  for (const [posicion, puntuacion] of [1, 2, 3, 4, 5].entries()) {
    const idRespuestaAsistente = 101 + posicion;
    const { estado, cuerpo } = await publicar(`/respuestas/${idRespuestaAsistente}/calificaciones`, {
      puntuacion,
      comentario: '  Revision correcta  ',
    });
    assert.equal(estado, 201);
    assert.equal(cuerpo.idRespuesta, idRespuestaAsistente);
    assert.equal(cuerpo.puntuacion, puntuacion);
    assert.equal(cuerpo.comentario, 'Revision correcta');
  }
});

test('POST calificacion rechaza puntuaciones no enteras, fuera de rango o no numericas', async () => {
  const puntuacionesInvalidas = [0, 6, 2.5, '3', null];
  for (const puntuacion of puntuacionesInvalidas) {
    const { estado, cuerpo } = await publicar('/respuestas/201/calificaciones', { puntuacion });
    assert.equal(estado, 400);
    assert.ok(cuerpo.error.detalles.length > 0);
  }
  const sinPuntuacion = await publicar('/respuestas/201/calificaciones', {});
  assert.equal(sinPuntuacion.estado, 400);
});

test('POST calificacion devuelve 404 si la respuesta no existe', async () => {
  const { estado, cuerpo } = await publicar('/respuestas/999/calificaciones', { puntuacion: 4 });
  assert.equal(estado, 404);
  assert.match(cuerpo.error.mensaje, /respuesta.*no existe/i);
});

test('POST calificacion devuelve 409 si la respuesta ya fue calificada', async () => {
  calificacionesPorRespuesta.set(201, { id: 90, idRespuesta: 201, puntuacion: 3, comentario: null });
  consultasSql.length = 0;
  const { estado, cuerpo } = await publicar('/respuestas/201/calificaciones', { puntuacion: 4 });
  assert.equal(estado, 409);
  assert.match(cuerpo.error.mensaje, /ya tiene una calificacion/i);

  await assert.rejects(
    () => repositorioCalificaciones.crear({ idRespuestaAsistente: 201, puntuacion: 4, comentario: null }),
    (error) => error.codigoHttp === 409,
  );
  assert.ok(consultasSql.some((consulta) => consulta.sentenciaSql.includes('FOR UPDATE')));
});

test('POST calificacion valida el comentario y lo limita a 500 caracteres', async () => {
  const largo = await publicar('/respuestas/101/calificaciones', { puntuacion: 4, comentario: 'x'.repeat(501) });
  const tipoInvalido = await publicar('/respuestas/101/calificaciones', { puntuacion: 4, comentario: 7 });
  assert.equal(largo.estado, 400);
  assert.equal(tipoInvalido.estado, 400);
});
