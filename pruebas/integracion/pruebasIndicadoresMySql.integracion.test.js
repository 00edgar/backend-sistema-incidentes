import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { ControladorIndicadores } from '../../src/adaptadores/entrada/http/controladores/controladorIndicadores.js';
import { manejadorErrores, rutaNoEncontrada } from '../../src/adaptadores/entrada/http/middlewares/manejadorErrores.js';
import { crearRutasIndicadores } from '../../src/adaptadores/entrada/http/rutas/rutasIndicadores.js';
import { RepositorioIndicadoresMySql } from '../../src/adaptadores/salida/persistencia/mysql/repositorioIndicadoresMySql.js';
import { CasoDeUsoObtenerCategoriaMasRecurrente } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerCategoriaMasRecurrente.js';
import { CasoDeUsoObtenerDistribucionPorCategoria } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerDistribucionPorCategoria.js';
import { CasoDeUsoObtenerDistribucionPorPrioridad } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerDistribucionPorPrioridad.js';
import { CasoDeUsoObtenerTasaResolucion } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTasaResolucion.js';
import { CasoDeUsoObtenerTendenciaTemporal } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTendenciaTemporal.js';
import { CasoDeUsoObtenerTiempoPromedioResolucion } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTiempoPromedioResolucion.js';
import { CasoDeUsoObtenerTotalPorPeriodo } from '../../src/aplicacion/casosDeUso/indicadores/casoDeUsoObtenerTotalPorPeriodo.js';
import { crearClienteMySql } from '../../src/configuracion/clienteMySql.js';
import { prepararBaseDatosDePrueba } from '../ayudantes/baseDatosDePrueba.js';

let entorno;
let clienteMySql;
let servidor;
let url;

const esquemaIndicadores = [
  `CREATE TABLE usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(160) NOT NULL,
    area VARCHAR(80) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE categorias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    descripcion VARCHAR(255) NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE incidentes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(160) NOT NULL,
    descripcion TEXT NOT NULL,
    idCategoria INT UNSIGNED NOT NULL,
    prioridad ENUM('Baja', 'Media', 'Alta', 'Critica') NOT NULL,
    estado ENUM('Abierto', 'En progreso', 'Resuelto', 'Cerrado') NOT NULL,
    fechaCreacion DATETIME(3) NOT NULL,
    fechaCierre DATETIME(3) NULL,
    idUsuarioResponsable INT UNSIGNED NOT NULL,
    FOREIGN KEY (idCategoria) REFERENCES categorias (id),
    FOREIGN KEY (idUsuarioResponsable) REFERENCES usuarios (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

before(async () => {
  entorno = await prepararBaseDatosDePrueba(esquemaIndicadores);
  if (!entorno.disponible) return;

  clienteMySql = crearClienteMySql(entorno.configuracionBaseDatos);
  await clienteMySql.ejecutar('INSERT INTO usuarios (nombre, correo, area) VALUES (?, ?, ?)', ['Persona de prueba', 'prueba@example.com', 'Soporte']);
  await clienteMySql.ejecutar('INSERT INTO categorias (nombre) VALUES (?), (?)', ['Redes', 'Equipos']);

  const incidentes = [
    [1, 'Alta', 'Resuelto', '2026-01-02 10:00:00.000', '2026-01-02 12:00:00.000'],
    [1, 'Alta', 'Abierto', '2026-01-02 11:00:00.000', null],
    [2, 'Media', 'Cerrado', '2026-01-03 10:00:00.000', '2026-01-03 18:30:00.000'],
    [1, 'Alta', 'Resuelto', '2026-01-08 10:00:00.000', '2026-01-08 13:00:00.000'],
  ];
  for (const [idCategoria, prioridad, estado, fechaCreacion, fechaCierre] of incidentes) {
    await clienteMySql.ejecutar(
      `INSERT INTO incidentes
       (titulo, descripcion, idCategoria, prioridad, estado, fechaCreacion, fechaCierre, idUsuarioResponsable)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['Incidente de prueba', 'Descripcion de prueba', idCategoria, prioridad, estado, fechaCreacion, fechaCierre, 1],
    );
  }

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
  aplicacion.use('/api', crearRutasIndicadores({ controladorIndicadores }));
  aplicacion.use(rutaNoEncontrada);
  aplicacion.use(manejadorErrores);
  servidor = await new Promise((resolver) => {
    const instancia = aplicacion.listen(0, () => resolver(instancia));
  });
  url = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(async () => {
  if (servidor) await new Promise((resolver, rechazar) => servidor.close((error) => (error ? rechazar(error) : resolver())));
  if (clienteMySql) await clienteMySql.cerrar();
  if (entorno && entorno.disponible) await entorno.limpiar();
});

async function consultar(ruta) {
  const respuesta = await fetch(`${url}${ruta}`);
  return { estado: respuesta.status, cuerpo: await respuesta.json() };
}

test('calcula los siete indicadores con datos reales de MySQL', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);

  const total = await consultar('/indicadores/total-por-periodo');
  const categorias = await consultar('/indicadores/por-categoria');
  const tasa = await consultar('/indicadores/tasa-resolucion');
  const diario = await consultar('/indicadores/tendencia?agrupacion=dia');
  const semanal = await consultar('/indicadores/tendencia?agrupacion=semana');
  const tiempos = await consultar('/indicadores/tiempo-promedio-resolucion');
  const recurrente = await consultar('/indicadores/categoria-mas-recurrente');
  const prioridades = await consultar('/indicadores/por-prioridad');

  assert.deepEqual(total, { estado: 200, cuerpo: { totalIncidentes: 4 } });
  assert.equal(categorias.estado, 200);
  assert.deepEqual(categorias.cuerpo.map(({ nombre, cantidad, porcentaje }) => ({ nombre, cantidad, porcentaje })), [
    { nombre: 'Redes', cantidad: 3, porcentaje: 75 },
    { nombre: 'Equipos', cantidad: 1, porcentaje: 25 },
  ]);
  assert.equal(categorias.cuerpo.reduce((suma, fila) => suma + fila.cantidad, 0), total.cuerpo.totalIncidentes);
  assert.equal(categorias.cuerpo.reduce((suma, fila) => suma + fila.porcentaje, 0), 100);
  assert.deepEqual(tasa, { estado: 200, cuerpo: { totalIncidentes: 4, incidentesResueltos: 3, tasaResolucion: 75 } });
  assert.deepEqual(diario.cuerpo.map(({ fecha, cantidad }) => ({ fecha, cantidad })), [
    { fecha: '2026-01-02', cantidad: 2 },
    { fecha: '2026-01-03', cantidad: 1 },
    { fecha: '2026-01-08', cantidad: 1 },
  ]);
  assert.deepEqual(semanal.cuerpo.map(({ anioSemana, cantidad }) => ({ anioSemana, cantidad })), [
    { anioSemana: 202601, cantidad: 3 },
    { anioSemana: 202602, cantidad: 1 },
  ]);
  assert.deepEqual(tiempos.cuerpo.map(({ nombre, promedioHoras }) => ({ nombre, promedioHoras })), [
    { nombre: 'Equipos', promedioHoras: 8.5 },
    { nombre: 'Redes', promedioHoras: 2.5 },
  ]);
  assert.deepEqual(
    { nombre: recurrente.cuerpo.nombre, cantidad: recurrente.cuerpo.cantidad, porcentaje: recurrente.cuerpo.porcentaje },
    { nombre: 'Redes', cantidad: 3, porcentaje: 75 },
  );
  assert.deepEqual(prioridades.cuerpo.map(({ prioridad, cantidad, porcentaje }) => ({ prioridad, cantidad, porcentaje })), [
    { prioridad: 'Alta', cantidad: 3, porcentaje: 75 },
    { prioridad: 'Media', cantidad: 1, porcentaje: 25 },
  ]);
});

test('filtra por fechas, categoria, prioridad y filtros combinados en MySQL', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);

  const desde = await consultar('/indicadores/total-por-periodo?fechaInicio=2026-01-03');
  const hasta = await consultar('/indicadores/total-por-periodo?fechaFin=2026-01-03');
  const categoria = await consultar('/indicadores/total-por-periodo?categoriaId=2');
  const prioridad = await consultar('/indicadores/total-por-periodo?prioridad=alta');
  const combinados = await consultar('/indicadores/total-por-periodo?fechaInicio=2026-01-02&fechaFin=2026-01-03&categoriaId=1&prioridad=alta');

  assert.equal(desde.cuerpo.totalIncidentes, 2);
  assert.equal(hasta.cuerpo.totalIncidentes, 3);
  assert.equal(categoria.cuerpo.totalIncidentes, 1);
  assert.equal(prioridad.cuerpo.totalIncidentes, 3);
  assert.equal(combinados.cuerpo.totalIncidentes, 2);
  assert.equal(combinados.estado, 200);
});

test('responde con ceros o listas vacias cuando MySQL no encuentra incidentes', async (contexto) => {
  if (!entorno.disponible) return contexto.skip(entorno.motivo);

  const total = await consultar('/indicadores/total-por-periodo?fechaInicio=2025-01-01&fechaFin=2025-01-02');
  const categorias = await consultar('/indicadores/por-categoria?fechaInicio=2025-01-01&fechaFin=2025-01-02');
  const recurrente = await consultar('/indicadores/categoria-mas-recurrente?fechaInicio=2025-01-01&fechaFin=2025-01-02');
  assert.equal(total.estado, 200);
  assert.equal(total.cuerpo.totalIncidentes, 0);
  assert.deepEqual(categorias.cuerpo, []);
  assert.deepEqual(recurrente.cuerpo, { categoriaId: null, nombre: null, cantidad: 0, porcentaje: 0 });
});
