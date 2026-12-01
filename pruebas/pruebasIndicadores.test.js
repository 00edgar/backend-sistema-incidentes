import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { ControladorIndicadores } from '../src/adaptadores/entrada/http/controladores/controladorIndicadores.js';
import { manejadorErrores, rutaNoEncontrada } from '../src/adaptadores/entrada/http/middlewares/manejadorErrores.js';
import { crearRutasIndicadores } from '../src/adaptadores/entrada/http/rutas/rutasIndicadores.js';
import { CasoDeUsoObtenerCategoriaMasRecurrente } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerCategoriaMasRecurrente.js';
import { CasoDeUsoObtenerDistribucionPorCategoria } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerDistribucionPorCategoria.js';
import { CasoDeUsoObtenerDistribucionPorPrioridad } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerDistribucionPorPrioridad.js';
import { CasoDeUsoObtenerTasaResolucion } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTasaResolucion.js';
import { CasoDeUsoObtenerTendenciaTemporal } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTendenciaTemporal.js';
import { CasoDeUsoObtenerTiempoPromedioResolucion } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTiempoPromedioResolucion.js';
import { CasoDeUsoObtenerTotalPorPeriodo } from '../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTotalPorPeriodo.js';
import { RepositorioIndicadoresMySql } from '../src/adaptadores/salida/persistencia/mysql/repositorioIndicadoresMySql.js';

const rutasIndicadores = [
  '/indicadores/total-por-periodo',
  '/indicadores/por-categoria',
  '/indicadores/tendencia',
  '/indicadores/tasa-resolucion',
  '/indicadores/tiempo-promedio-resolucion',
  '/indicadores/categoria-mas-recurrente',
  '/indicadores/por-prioridad',
];

const resultadosEsperados = {
  total: [{ totalIncidentes: '6' }],
  categorias: [
    { categoriaId: 2, nombre: 'Redes', cantidad: '4', porcentaje: '66.67' },
    { categoriaId: 1, nombre: 'Equipos', cantidad: '2', porcentaje: '33.33' },
  ],
  tendenciaDiaria: [
    { fecha: '2026-01-02', cantidad: '2' },
    { fecha: '2026-01-03', cantidad: '4' },
  ],
  tendenciaSemanal: [
    { anioSemana: 202601, inicioSemana: '2026-01-01', cantidad: '6' },
  ],
  tasa: [{ totalIncidentes: '6', incidentesResueltos: '3', tasaResolucion: '50.00' }],
  tiempoPromedio: [
    { categoriaId: 2, nombre: 'Redes', cantidad: '2', promedioHoras: '8.50' },
  ],
  recurrente: [{ categoriaId: 2, nombre: 'Redes', cantidad: '4', porcentaje: '66.67' }],
  prioridades: [
    { prioridad: 'Alta', cantidad: '4', porcentaje: '66.67' },
    { prioridad: 'Baja', cantidad: '2', porcentaje: '33.33' },
  ],
};

let sinResultados = false;
const consultas = [];
const clienteMySql = {
  async consultar(sentenciaSql, parametros) {
    consultas.push({ sentenciaSql, parametros });
    if (sinResultados) {
      if (sentenciaSql.includes('SUM(CASE WHEN')) {
        return [{ totalIncidentes: '0', incidentesResueltos: '0', tasaResolucion: '0' }];
      }
      if (sentenciaSql.includes('COUNT(*) AS totalIncidentes')) return [{ totalIncidentes: '0' }];
      return [];
    }

    if (sentenciaSql.includes('SUM(CASE WHEN')) return resultadosEsperados.tasa;
    if (sentenciaSql.includes('TIMESTAMPDIFF')) return resultadosEsperados.tiempoPromedio;
    if (sentenciaSql.includes('YEARWEEK')) return resultadosEsperados.tendenciaSemanal;
    if (sentenciaSql.includes('DATE(i.fechaCreacion)')) return resultadosEsperados.tendenciaDiaria;
    if (sentenciaSql.includes('COUNT(*) AS totalIncidentes')) return resultadosEsperados.total;
    if (sentenciaSql.includes('LIMIT 1')) return resultadosEsperados.recurrente;
    if (sentenciaSql.includes('i.prioridad,')) return resultadosEsperados.prioridades;
    if (sentenciaSql.includes('INNER JOIN categorias')) return resultadosEsperados.categorias;
    return [];
  },
};

const repositorioIndicadores = new RepositorioIndicadoresMySql({ clienteMySql });
const controladorIndicadores = new ControladorIndicadores({
  obtenerTotalPorPeriodo: new CasoDeUsoObtenerTotalPorPeriodo({ repositorioIndicadores }),
  obtenerDistribucionPorCategoria: new CasoDeUsoObtenerDistribucionPorCategoria({ repositorioIndicadores }),
  obtenerTendenciaTemporal: new CasoDeUsoObtenerTendenciaTemporal({ repositorioIndicadores }),
  obtenerTasaResolucion: new CasoDeUsoObtenerTasaResolucion({ repositorioIndicadores }),
  obtenerTiempoPromedioResolucion: new CasoDeUsoObtenerTiempoPromedioResolucion({ repositorioIndicadores }),
  obtenerCategoriaMasRecurrente: new CasoDeUsoObtenerCategoriaMasRecurrente({ repositorioIndicadores }),
  obtenerDistribucionPorPrioridad: new CasoDeUsoObtenerDistribucionPorPrioridad({ repositorioIndicadores }),
});

const aplicacion = express();
aplicacion.use(crearRutasIndicadores({ controladorIndicadores }));
aplicacion.use(rutaNoEncontrada);
aplicacion.use(manejadorErrores);

let servidor;
let url;

before(async () => {
  servidor = await new Promise((resolver) => {
    const instancia = aplicacion.listen(0, () => resolver(instancia));
  });
  url = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  await new Promise((resolver, rechazar) => servidor.close((error) => (error ? rechazar(error) : resolver())));
});

async function consultar(ruta) {
  const respuesta = await fetch(`${url}${ruta}`);
  return { estado: respuesta.status, cuerpo: await respuesta.json() };
}

test('consulta los siete indicadores sin filtros', async () => {
  sinResultados = false;
  consultas.length = 0;
  const respuestas = await Promise.all(rutasIndicadores.map(consultar));
  assert.deepEqual(respuestas.map((respuesta) => respuesta.estado), Array(7).fill(200));
  assert.deepEqual(respuestas[0].cuerpo, { totalIncidentes: 6 });
  assert.equal(respuestas[1].cuerpo.length, 2);
  assert.equal(respuestas[2].cuerpo.length, 2);
  assert.deepEqual(respuestas[3].cuerpo, { totalIncidentes: 6, incidentesResueltos: 3, tasaResolucion: 50 });
  assert.equal(respuestas[4].cuerpo[0].promedioHoras, 8.5);
  assert.deepEqual(respuestas[5].cuerpo, { categoriaId: 2, nombre: 'Redes', cantidad: 4, porcentaje: 66.67 });
  assert.equal(respuestas[6].cuerpo.length, 2);
  assert.equal(consultas.length, 7);
  assert.ok(consultas.every((consulta) => consulta.parametros.length === 0 || consulta.parametros.every((valor) => ['Resuelto', 'Cerrado'].includes(valor))));
});

test('la tendencia permite agrupacion diaria y semanal en orden cronologico', async () => {
  sinResultados = false;
  const diario = await consultar('/indicadores/tendencia?agrupacion=dia');
  const semanal = await consultar('/indicadores/tendencia?agrupacion=semana');
  assert.equal(diario.estado, 200);
  assert.deepEqual(diario.cuerpo.map((fila) => fila.fecha), ['2026-01-02', '2026-01-03']);
  assert.equal(semanal.estado, 200);
  assert.deepEqual(semanal.cuerpo.map((fila) => fila.anioSemana), [202601]);
});

test('las cantidades por categoria y sus porcentajes son matematicamente coherentes', async () => {
  sinResultados = false;
  const { cuerpo: categorias } = await consultar('/indicadores/por-categoria');
  assert.equal(categorias.reduce((suma, categoria) => suma + categoria.cantidad, 0), 6);
  assert.ok(Math.abs(categorias.reduce((suma, categoria) => suma + categoria.porcentaje, 0) - 100) <= 0.01);
});

test('aplica cada filtro y los parametros combinados de forma parametrizada', async () => {
  sinResultados = false;
  const filtros = [
    ['fechaInicio=2026-01-01', ['2026-01-01']],
    ['fechaFin=2026-01-31', ['2026-01-31']],
    ['categoriaId=2', [2]],
    ['prioridad=alta', ['Alta']],
    ['fechaInicio=2026-01-01&fechaFin=2026-01-31&categoriaId=2&prioridad=alta', ['2026-01-01', '2026-01-31', 2, 'Alta']],
  ];

  for (const [cadenaFiltros, parametrosEsperados] of filtros) {
    consultas.length = 0;
    const { estado } = await consultar(`/indicadores/total-por-periodo?${cadenaFiltros}`);
    assert.equal(estado, 200);
    assert.deepEqual(consultas[0].parametros, parametrosEsperados);
    assert.equal((consultas[0].sentenciaSql.match(/\?/g) || []).length, parametrosEsperados.length);
  }
});

test('todos los indicadores aceptan los filtros combinados', async () => {
  sinResultados = false;
  const filtros = '?fechaInicio=2026-01-01&fechaFin=2026-01-31&categoriaId=2&prioridad=alta';
  const respuestas = await Promise.all(rutasIndicadores.map((ruta) => consultar(`${ruta}${filtros}`)));
  assert.ok(respuestas.every((respuesta) => respuesta.estado === 200));
  assert.ok(consultas.length >= 7);
  for (const consulta of consultas) {
    assert.ok(consulta.parametros.includes('2026-01-01'));
    assert.ok(consulta.parametros.includes('2026-01-31'));
    assert.ok(consulta.parametros.includes(2));
    assert.ok(consulta.parametros.includes('Alta'));
    assert.equal((consulta.sentenciaSql.match(/\?/g) || []).length, consulta.parametros.length);
  }
});

test('rechaza filtros invalidos con errores claros HTTP 400', async () => {
  const filtrosInvalidos = [
    '?fechaInicio=2026-02-30',
    '?fechaInicio=2026-02-02&fechaFin=2026-02-01',
    '?categoriaId=abc',
    '?prioridad=Urgente',
    '?agrupacion=mensual',
  ];
  for (const filtros of filtrosInvalidos) {
    const { estado, cuerpo } = await consultar(`/indicadores/total-por-periodo${filtros}`);
    assert.equal(estado, 400);
    assert.match(cuerpo.error.mensaje, /invalidos/i);
    assert.ok(cuerpo.error.detalles.some((detalle) => detalle.mensaje.length > 0));
  }
});

test('devuelve ceros y arreglos vacios cuando ningun incidente coincide', async () => {
  sinResultados = true;
  const respuestas = await Promise.all(rutasIndicadores.map(consultar));
  sinResultados = false;
  assert.ok(respuestas.every((respuesta) => respuesta.estado === 200));
  assert.deepEqual(respuestas[0].cuerpo, { totalIncidentes: 0 });
  assert.deepEqual(respuestas[1].cuerpo, []);
  assert.deepEqual(respuestas[2].cuerpo, []);
  assert.deepEqual(respuestas[3].cuerpo, { totalIncidentes: 0, incidentesResueltos: 0, tasaResolucion: 0 });
  assert.deepEqual(respuestas[4].cuerpo, []);
  assert.deepEqual(respuestas[5].cuerpo, { categoriaId: null, nombre: null, cantidad: 0, porcentaje: 0 });
  assert.deepEqual(respuestas[6].cuerpo, []);
});
