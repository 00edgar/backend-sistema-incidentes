import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RepositorioArticulosPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioArticulosPostgreSQL.js';
import { RepositorioCalificacionesPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioCalificacionesPostgreSQL.js';
import { RepositorioCategoriasPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioCategoriasPostgreSQL.js';
import { RepositorioConsultasIAPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioConsultasIAPostgreSQL.js';
import { RepositorioIncidentesPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioIncidentesPostgreSQL.js';
import { RepositorioIndicadoresPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioIndicadoresPostgreSQL.js';
import { RepositorioUsuariosPostgreSQL } from '../../src/adaptadores/salida/persistencia/postgresql/repositorioUsuariosPostgreSQL.js';
import { crearClientePostgreSQL } from '../../src/configuracion/clientePostgreSQL.js';
import { ESTADOS_CONSULTA_IA } from '../../src/dominio/constantes/estadosConsultaIA.js';
import { ESTADOS_INCIDENTE } from '../../src/dominio/constantes/estadosIncidente.js';
import { ESTADOS_ARTICULO } from '../../src/dominio/constantes/estadosArticulo.js';
import { ErrorBaseDeDatosNoDisponible } from '../../src/dominio/errores/errorBaseDeDatosNoDisponible.js';
import { ErrorDeValidacion } from '../../src/dominio/errores/errorDeValidacion.js';
import { ErrorNoEncontrado } from '../../src/dominio/errores/errorNoEncontrado.js';
import { ErrorNoImplementado } from '../../src/dominio/errores/errorNoImplementado.js';
import { ErrorReglaDeNegocio } from '../../src/dominio/errores/errorReglaDeNegocio.js';
import { crearConfiguracionBaseDatos, detectarMotivoDeOmision, prepararEsquemaDePrueba } from '../ayudas/prepararEsquemaDePrueba.js';

const motivoOmision = await detectarMotivoDeOmision();

describe('repositorios PostgreSQL contra una base real', { skip: motivoOmision ?? false }, () => {
  let esquemaDePrueba;
  let clientePostgreSQL;
  let repositorioUsuarios;
  let repositorioCategorias;
  let repositorioIncidentes;
  let repositorioArticulos;
  let repositorioConsultasIA;
  let repositorioCalificaciones;
  let idUsuario;
  let idCategoria;
  let idOtraCategoria;

  before(async () => {
    esquemaDePrueba = await prepararEsquemaDePrueba();
    clientePostgreSQL = crearClientePostgreSQL(crearConfiguracionBaseDatos(esquemaDePrueba.urlBaseDatos));
    repositorioUsuarios = new RepositorioUsuariosPostgreSQL({ clientePostgreSQL });
    repositorioCategorias = new RepositorioCategoriasPostgreSQL({ clientePostgreSQL });
    repositorioIncidentes = new RepositorioIncidentesPostgreSQL({ clientePostgreSQL });
    repositorioArticulos = new RepositorioArticulosPostgreSQL({ clientePostgreSQL });
    repositorioConsultasIA = new RepositorioConsultasIAPostgreSQL({ clientePostgreSQL });
    repositorioCalificaciones = new RepositorioCalificacionesPostgreSQL({ clientePostgreSQL });
    await esquemaDePrueba.consultaDirecta(
      `INSERT INTO "Usuario" ("nombre","correo","area") VALUES ('Beatriz Soto','beatriz@empresa.com','Soporte'),('Alberto Rios','alberto@empresa.com','Redes')`,
    );
    await esquemaDePrueba.consultaDirecta(`INSERT INTO "Categoria" ("nombre","descripcion") VALUES ('Hardware','Equipos'),('Conectividad',NULL)`);
    idUsuario = (await esquemaDePrueba.consultaDirecta(`SELECT "id" FROM "Usuario" WHERE "correo" = 'beatriz@empresa.com'`)).rows[0].id;
    idCategoria = (await esquemaDePrueba.consultaDirecta(`SELECT "id" FROM "Categoria" WHERE "nombre" = 'Hardware'`)).rows[0].id;
    idOtraCategoria = (await esquemaDePrueba.consultaDirecta(`SELECT "id" FROM "Categoria" WHERE "nombre" = 'Conectividad'`)).rows[0].id;
  });

  after(async () => {
    await clientePostgreSQL.cerrar();
    await esquemaDePrueba.liberar();
  });

  describe('usuarios y categorias', () => {
    it('lista usuarios ordenados por nombre', async () => {
      const usuarios = await repositorioUsuarios.listar();
      assert.deepEqual(usuarios.map((usuario) => usuario.nombre), ['Alberto Rios', 'Beatriz Soto']);
      assert.deepEqual(Object.keys(usuarios[0]).sort(), ['area', 'correo', 'id', 'nombre']);
    });

    it('obtiene un usuario por id o null si no existe', async () => {
      assert.equal((await repositorioUsuarios.obtenerPorId(idUsuario)).correo, 'beatriz@empresa.com');
      assert.equal(await repositorioUsuarios.obtenerPorId(999999), null);
    });

    it('lista categorias y conserva la descripcion nula', async () => {
      const categorias = await repositorioCategorias.listar();
      assert.deepEqual(categorias.map((categoria) => categoria.nombre), ['Conectividad', 'Hardware']);
      assert.equal(categorias[0].descripcion, null);
      assert.equal((await repositorioCategorias.obtenerPorId(idCategoria)).nombre, 'Hardware');
      assert.equal(await repositorioCategorias.obtenerPorId(999999), null);
    });
  });

  describe('incidentes', () => {
    const datosIncidente = (extras = {}) => ({
      titulo: 'Impresora sin conexion',
      descripcion: 'No imprime desde la red',
      idCategoria,
      prioridad: 'Alta',
      idUsuarioResponsable: idUsuario,
      ...extras,
    });

    it('crea un incidente Abierto con fecha de creacion y sin fecha de cierre', async () => {
      const antes = Date.now();
      const creado = await repositorioIncidentes.crear(datosIncidente());
      assert.equal(creado.estado, ESTADOS_INCIDENTE.ABIERTO);
      assert.equal(creado.fechaCierre, null);
      assert.ok(creado.fechaCreacion instanceof Date);
      assert.ok(Math.abs(creado.fechaCreacion.getTime() - antes) < 5000, 'la fecha de creacion debe estar en UTC y ser reciente');
      assert.equal(creado.idCategoria, idCategoria);
    });

    it('guarda los textos con acentos, comillas y caracteres SQL sin interpretarlos', async () => {
      const titulo = `Error "crítico": '; DROP TABLE "Incidente"; -- ñandú`;
      const creado = await repositorioIncidentes.crear(datosIncidente({ titulo }));
      assert.equal((await repositorioIncidentes.obtenerPorId(creado.id)).titulo, titulo);
    });

    it('rechaza una categoria inexistente con un error 409 de regla de negocio', async () => {
      await assert.rejects(repositorioIncidentes.crear(datosIncidente({ idCategoria: 999999 })), (error) => {
        assert.ok(error instanceof ErrorReglaDeNegocio);
        assert.equal(error.detalles.restriccion, 'Incidente_idCategoria_fkey');
        return true;
      });
    });

    it('rechaza una prioridad fuera del enumerado con un error 400', async () => {
      await assert.rejects(repositorioIncidentes.crear(datosIncidente({ prioridad: 'Urgente' })), ErrorDeValidacion);
    });

    it('obtiene por id o devuelve null', async () => {
      const creado = await repositorioIncidentes.crear(datosIncidente({ titulo: 'Para consultar' }));
      assert.equal((await repositorioIncidentes.obtenerPorId(creado.id)).titulo, 'Para consultar');
      assert.equal(await repositorioIncidentes.obtenerPorId(999999), null);
    });

    it('lista con filtros combinados, orden y paginacion', async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "Incidente" RESTART IDENTITY CASCADE`);
      for (let numero = 1; numero <= 7; numero += 1) {
        await repositorioIncidentes.crear(
          datosIncidente({
            titulo: `Incidente ${numero}`,
            idCategoria: numero % 2 === 0 ? idCategoria : idOtraCategoria,
            prioridad: numero <= 3 ? 'Baja' : 'Critica',
          }),
        );
      }
      const todos = await repositorioIncidentes.listar({});
      assert.equal(todos.total, 7);
      assert.equal(todos.pagina, 1);
      assert.equal(todos.tamanoPagina, 20);
      assert.equal(todos.elementos[0].titulo, 'Incidente 7');

      const porCategoria = await repositorioIncidentes.listar({ idCategoria });
      assert.deepEqual(porCategoria.elementos.map((incidente) => incidente.titulo), ['Incidente 6', 'Incidente 4', 'Incidente 2']);

      const combinado = await repositorioIncidentes.listar({ idCategoria, prioridad: 'Critica' });
      assert.deepEqual(combinado.elementos.map((incidente) => incidente.titulo), ['Incidente 6', 'Incidente 4']);
      assert.equal(combinado.total, 2);

      const segundaPagina = await repositorioIncidentes.listar({ pagina: 2, tamanoPagina: 3 });
      assert.deepEqual(segundaPagina.elementos.map((incidente) => incidente.titulo), ['Incidente 4', 'Incidente 3', 'Incidente 2']);
      assert.equal(segundaPagina.total, 7);

      const tamanoAcotado = await repositorioIncidentes.listar({ tamanoPagina: 100000 });
      assert.equal(tamanoAcotado.tamanoPagina, 100);

      const sinCoincidencias = await repositorioIncidentes.listar({ estado: 'Cerrado' });
      assert.deepEqual(sinCoincidencias, { elementos: [], total: 0, pagina: 1, tamanoPagina: 20 });
    });

    it('filtra por rango de fechas de creacion', async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "Incidente" RESTART IDENTITY CASCADE`);
      await esquemaDePrueba.consultaDirecta(
        `INSERT INTO "Incidente" ("titulo","descripcion","idCategoria","prioridad","idUsuarioResponsable","fechaCreacion") VALUES
         ('Enero','d',${idCategoria},'Baja',${idUsuario},'2026-01-15 10:00:00'),
         ('Febrero','d',${idCategoria},'Baja',${idUsuario},'2026-02-15 10:00:00'),
         ('Marzo','d',${idCategoria},'Baja',${idUsuario},'2026-03-15 10:00:00')`,
      );
      const resultado = await repositorioIncidentes.listar({ fechaDesde: '2026-02-01', fechaHasta: new Date('2026-03-01T00:00:00Z') });
      assert.deepEqual(resultado.elementos.map((incidente) => incidente.titulo), ['Febrero']);
      assert.equal(resultado.elementos[0].fechaCreacion.toISOString(), '2026-02-15T10:00:00.000Z');
    });

    it('al resolver fija la fecha de cierre y al reabrir la limpia', async () => {
      const creado = await repositorioIncidentes.crear(datosIncidente({ titulo: 'Ciclo de estados' }));
      const enProgreso = await repositorioIncidentes.actualizarEstado(creado.id, ESTADOS_INCIDENTE.EN_PROGRESO);
      assert.equal(enProgreso.estado, ESTADOS_INCIDENTE.EN_PROGRESO);
      assert.equal(enProgreso.fechaCierre, null);
      const resuelto = await repositorioIncidentes.actualizarEstado(creado.id, ESTADOS_INCIDENTE.RESUELTO);
      assert.equal(resuelto.estado, ESTADOS_INCIDENTE.RESUELTO);
      assert.ok(resuelto.fechaCierre instanceof Date);
      assert.ok(resuelto.fechaCierre.getTime() >= resuelto.fechaCreacion.getTime());
      const cerrado = await repositorioIncidentes.actualizarEstado(creado.id, ESTADOS_INCIDENTE.CERRADO);
      assert.equal(cerrado.fechaCierre.getTime(), resuelto.fechaCierre.getTime());
      const reabierto = await repositorioIncidentes.actualizarEstado(creado.id, ESTADOS_INCIDENTE.ABIERTO);
      assert.equal(reabierto.fechaCierre, null);
    });

    it('devuelve null al actualizar un incidente inexistente y rechaza estados invalidos', async () => {
      assert.equal(await repositorioIncidentes.actualizarEstado(999999, ESTADOS_INCIDENTE.CERRADO), null);
      const creado = await repositorioIncidentes.crear(datosIncidente({ titulo: 'Estado invalido' }));
      await assert.rejects(repositorioIncidentes.actualizarEstado(creado.id, 'Pausado'), ErrorDeValidacion);
    });
  });

  describe('articulos de conocimiento', () => {
    const datosArticulo = (extras = {}) => ({
      titulo: '[Hardware] Teclado sin respuesta',
      problema: 'Teclas que no responden',
      sintomas: 'Letras que no se escriben',
      causa: 'Suciedad',
      solucion: 'Limpiar el teclado',
      ...extras,
    });

    it('crea un articulo Activo y no verificado por defecto', async () => {
      const creado = await repositorioArticulos.crear(datosArticulo());
      assert.equal(creado.estado, ESTADOS_ARTICULO.ACTIVO);
      assert.equal(creado.verificado, false);
      assert.ok(creado.fecha instanceof Date);
    });

    it('rechaza un titulo repetido con un error 409', async () => {
      await assert.rejects(repositorioArticulos.crear(datosArticulo()), (error) => {
        assert.ok(error instanceof ErrorReglaDeNegocio);
        assert.equal(error.detalles.restriccion, 'ArticuloConocimiento_titulo_key');
        return true;
      });
    });

    it('rechaza campos obligatorios nulos con un error 400', async () => {
      await assert.rejects(repositorioArticulos.crear(datosArticulo({ titulo: 'Otro', solucion: null })), ErrorDeValidacion);
    });

    it('edita solo los campos enviados y devuelve null si no existe', async () => {
      const creado = await repositorioArticulos.crear(datosArticulo({ titulo: '[Hardware] Para editar' }));
      const editado = await repositorioArticulos.editar(creado.id, { solucion: 'Nueva solucion', verificado: true });
      assert.equal(editado.solucion, 'Nueva solucion');
      assert.equal(editado.verificado, true);
      assert.equal(editado.titulo, '[Hardware] Para editar');
      const sinCambios = await repositorioArticulos.editar(creado.id, {});
      assert.equal(sinCambios.solucion, 'Nueva solucion');
      assert.equal(await repositorioArticulos.editar(999999, { solucion: 'x' }), null);
    });

    it('no permite editar columnas que no son editables', async () => {
      const creado = await repositorioArticulos.crear(datosArticulo({ titulo: '[Hardware] Protegido' }));
      const editado = await repositorioArticulos.editar(creado.id, { id: 99999, estado: 'Inactivo', solucion: 'Cambio permitido' });
      assert.equal(editado.id, creado.id);
      assert.equal(editado.estado, ESTADOS_ARTICULO.ACTIVO);
    });

    it('cambia el estado y rechaza valores fuera del enumerado', async () => {
      const creado = await repositorioArticulos.crear(datosArticulo({ titulo: '[Software] Cambio de estado' }));
      assert.equal((await repositorioArticulos.cambiarEstado(creado.id, ESTADOS_ARTICULO.INACTIVO)).estado, ESTADOS_ARTICULO.INACTIVO);
      assert.equal(await repositorioArticulos.cambiarEstado(999999, ESTADOS_ARTICULO.ACTIVO), null);
      await assert.rejects(repositorioArticulos.cambiarEstado(creado.id, 'Borrado'), ErrorDeValidacion);
    });

    it('lista con filtros de estado, verificado, categoria y texto', async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "ArticuloConocimiento" RESTART IDENTITY CASCADE`);
      await repositorioArticulos.crear(datosArticulo({ titulo: '[Hardware] Disco con ruidos', problema: 'Clic constante', verificado: true }));
      await repositorioArticulos.crear(datosArticulo({ titulo: '[Hardware] Monitor parpadea', verificado: false }));
      const inactivo = await repositorioArticulos.crear(datosArticulo({ titulo: '[Conectividad] VPN falla', verificado: true }));
      await repositorioArticulos.cambiarEstado(inactivo.id, ESTADOS_ARTICULO.INACTIVO);
      await repositorioArticulos.crear(datosArticulo({ titulo: '[Conectividad] Wi-Fi 100% caido_', problema: 'Sin senal' }));

      assert.equal((await repositorioArticulos.listar()).length, 4);
      assert.equal((await repositorioArticulos.listar({ estado: 'Inactivo' })).length, 1);
      assert.equal((await repositorioArticulos.listar({ verificado: true })).length, 2);
      assert.equal((await repositorioArticulos.listar({ verificado: 'false' })).length, 2);
      assert.equal((await repositorioArticulos.listar({ categoria: 'Hardware' })).length, 2);
      assert.deepEqual((await repositorioArticulos.listar({ texto: 'clic' })).map((articulo) => articulo.titulo), ['[Hardware] Disco con ruidos']);
      assert.equal((await repositorioArticulos.listar({ texto: '100%' })).length, 1);
      assert.equal((await repositorioArticulos.listar({ texto: '%' })).length, 1);
      assert.equal((await repositorioArticulos.listar({ categoria: 'Hardware', verificado: true, estado: 'Activo' })).length, 1);
      assert.equal((await repositorioArticulos.listar({ texto: "' OR '1'='1" })).length, 0);
    });

    it('solo devuelve como fuente los articulos existentes, activos y verificados', async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "ArticuloConocimiento" RESTART IDENTITY CASCADE`);
      const elegible = await repositorioArticulos.crear(datosArticulo({ titulo: 'Elegible', verificado: true }));
      const noVerificado = await repositorioArticulos.crear(datosArticulo({ titulo: 'No verificado', verificado: false }));
      const inactivo = await repositorioArticulos.crear(datosArticulo({ titulo: 'Inactivo', verificado: true }));
      await repositorioArticulos.cambiarEstado(inactivo.id, ESTADOS_ARTICULO.INACTIVO);
      const resultado = await repositorioArticulos.obtenerElegiblesComoFuente([elegible.id, noVerificado.id, inactivo.id, 999999]);
      assert.deepEqual(resultado.map((articulo) => articulo.id), [elegible.id]);
      assert.deepEqual(await repositorioArticulos.obtenerElegiblesComoFuente([]), []);
    });
  });

  describe('consultas de IA, respuestas, fuentes y calificaciones', () => {
    let idIncidente;
    let idArticuloUno;
    let idArticuloDos;

    before(async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "ArticuloConocimiento", "Incidente" RESTART IDENTITY CASCADE`);
      idIncidente = (
        await repositorioIncidentes.crear({
          titulo: 'Sin internet',
          descripcion: 'IP 169.254',
          idCategoria,
          prioridad: 'Alta',
          idUsuarioResponsable: idUsuario,
        })
      ).id;
      idArticuloUno = (
        await repositorioArticulos.crear({ titulo: 'Articulo uno', problema: 'p', sintomas: 's', causa: 'c', solucion: 'x', verificado: true })
      ).id;
      idArticuloDos = (
        await repositorioArticulos.crear({ titulo: 'Articulo dos', problema: 'p', sintomas: 's', causa: 'c', solucion: 'y', verificado: true })
      ).id;
    });

    it('crea una consulta en estado Pendiente', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Como restablezco la red?' });
      assert.equal(consulta.estado, ESTADOS_CONSULTA_IA.PENDIENTE);
      assert.equal(consulta.idIncidente, idIncidente);
    });

    it('rechaza una consulta de un incidente inexistente con 409', async () => {
      await assert.rejects(repositorioConsultasIA.crearPendiente({ idIncidente: 999999, pregunta: 'x' }), ErrorReglaDeNegocio);
    });

    it('registra respuesta y fuentes en una sola transaccion y fija el estado Respondida', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Con fuentes' });
      const resultado = await repositorioConsultasIA.registrarRespuesta({
        idConsulta: consulta.id,
        respuesta: 'Reinicie el adaptador de red',
        fuentes: [
          { idArticulo: idArticuloUno, similitud: 0.91 },
          { idArticulo: idArticuloDos, similitud: 0.74 },
        ],
      });
      assert.equal(resultado.consulta.estado, ESTADOS_CONSULTA_IA.RESPONDIDA);
      assert.equal(resultado.respuesta.idConsulta, consulta.id);
      assert.equal(resultado.fuentes.length, 2);
      assert.equal(resultado.fuentes[0].similitud, 0.91);
    });

    it('sin fuentes registra la respuesta con estado Sin resultados', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Sin fuentes' });
      const resultado = await repositorioConsultasIA.registrarRespuesta({
        idConsulta: consulta.id,
        respuesta: 'No hay informacion suficiente',
        fuentes: [],
      });
      assert.equal(resultado.consulta.estado, ESTADOS_CONSULTA_IA.SIN_RESULTADOS);
      assert.deepEqual(resultado.fuentes, []);
    });

    it('si una fuente es invalida revierte todo: ni respuesta ni cambio de estado', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Se revierte' });
      await assert.rejects(
        repositorioConsultasIA.registrarRespuesta({
          idConsulta: consulta.id,
          respuesta: 'No debe guardarse',
          fuentes: [
            { idArticulo: idArticuloUno, similitud: 0.8 },
            { idArticulo: 999999, similitud: 0.7 },
          ],
        }),
        ErrorReglaDeNegocio,
      );
      const respuestas = await esquemaDePrueba.consultaDirecta(`SELECT COUNT(*)::int AS total FROM "RespuestaIA" WHERE "idConsulta" = $1`, [consulta.id]);
      assert.equal(respuestas.rows[0].total, 0);
      const estado = await esquemaDePrueba.consultaDirecta(`SELECT "estado" FROM "ConsultaIA" WHERE "id" = $1`, [consulta.id]);
      assert.equal(estado.rows[0].estado, ESTADOS_CONSULTA_IA.PENDIENTE);
    });

    it('rechaza una similitud fuera de rango y revierte', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Similitud invalida' });
      await assert.rejects(
        repositorioConsultasIA.registrarRespuesta({
          idConsulta: consulta.id,
          respuesta: 'x',
          fuentes: [{ idArticulo: idArticuloUno, similitud: 1.5 }],
        }),
        ErrorDeValidacion,
      );
    });

    it('registrar la respuesta de una consulta inexistente da 404', async () => {
      await assert.rejects(
        repositorioConsultasIA.registrarRespuesta({ idConsulta: 999999, respuesta: 'x', fuentes: [] }),
        ErrorNoEncontrado,
      );
    });

    it('actualiza el estado de una consulta o devuelve null', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Falla del servicio' });
      const actualizada = await repositorioConsultasIA.actualizarEstado(consulta.id, ESTADOS_CONSULTA_IA.ERROR);
      assert.equal(actualizada.estado, ESTADOS_CONSULTA_IA.ERROR);
      assert.equal(await repositorioConsultasIA.actualizarEstado(999999, ESTADOS_CONSULTA_IA.ERROR), null);
      await assert.rejects(repositorioConsultasIA.actualizarEstado(consulta.id, 'Cancelada'), ErrorDeValidacion);
    });

    it('califica una respuesta, evita duplicados y valida el rango 1 a 5', async () => {
      const consulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Para calificar' });
      const { respuesta } = await repositorioConsultasIA.registrarRespuesta({
        idConsulta: consulta.id,
        respuesta: 'Respuesta util',
        fuentes: [{ idArticulo: idArticuloUno, similitud: 0.9 }],
      });
      assert.equal(await repositorioCalificaciones.obtenerPorRespuesta(respuesta.id), null);
      const calificacion = await repositorioCalificaciones.crear({ idRespuesta: respuesta.id, puntuacion: 5, comentario: 'Resolvio el problema' });
      assert.equal(calificacion.puntuacion, 5);
      assert.equal((await repositorioCalificaciones.obtenerPorRespuesta(respuesta.id)).comentario, 'Resolvio el problema');
      await assert.rejects(repositorioCalificaciones.crear({ idRespuesta: respuesta.id, puntuacion: 3 }), ErrorReglaDeNegocio);
      await assert.rejects(repositorioCalificaciones.crear({ idRespuesta: 999999, puntuacion: 3 }), ErrorReglaDeNegocio);
      const segundaConsulta = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Otra' });
      const otraRespuesta = await repositorioConsultasIA.registrarRespuesta({ idConsulta: segundaConsulta.id, respuesta: 'r', fuentes: [] });
      await assert.rejects(repositorioCalificaciones.crear({ idRespuesta: otraRespuesta.respuesta.id, puntuacion: 0 }), ErrorDeValidacion);
      await assert.rejects(repositorioCalificaciones.crear({ idRespuesta: otraRespuesta.respuesta.id, puntuacion: 6 }), ErrorDeValidacion);
    });

    it('el historial devuelve consultas recientes primero con respuestas, fuentes ordenadas y calificacion', async () => {
      await esquemaDePrueba.consultaDirecta(`TRUNCATE "ConsultaIA" RESTART IDENTITY CASCADE`);
      const primera = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Primera' });
      const registrada = await repositorioConsultasIA.registrarRespuesta({
        idConsulta: primera.id,
        respuesta: 'Respuesta con dos fuentes',
        fuentes: [
          { idArticulo: idArticuloDos, similitud: 0.5 },
          { idArticulo: idArticuloUno, similitud: 0.95 },
        ],
      });
      await repositorioCalificaciones.crear({ idRespuesta: registrada.respuesta.id, puntuacion: 4 });
      const segunda = await repositorioConsultasIA.crearPendiente({ idIncidente, pregunta: 'Segunda' });

      const historial = await repositorioConsultasIA.listarPorIncidente(idIncidente);
      assert.deepEqual(historial.map((consulta) => consulta.pregunta), ['Segunda', 'Primera']);
      assert.equal(historial[0].id, segunda.id);
      assert.deepEqual(historial[0].respuestas, []);
      const [respuesta] = historial[1].respuestas;
      assert.equal(respuesta.respuesta, 'Respuesta con dos fuentes');
      assert.deepEqual(respuesta.fuentes.map((fuente) => [fuente.titulo, fuente.similitud]), [
        ['Articulo uno', 0.95],
        ['Articulo dos', 0.5],
      ]);
      assert.equal(respuesta.calificacion.puntuacion, 4);
      assert.deepEqual(await repositorioConsultasIA.listarPorIncidente(999999), []);
    });
  });

  describe('indicadores', () => {
    it('siguen pendientes de programar y responden 501 controlado', async () => {
      const repositorioIndicadores = new RepositorioIndicadoresPostgreSQL({ clientePostgreSQL });
      await assert.rejects(repositorioIndicadores.totalPorPeriodo({}), ErrorNoImplementado);
    });
  });

  describe('resiliencia', () => {
    it('al cerrar el cliente se puede volver a usar y reabre el pool', async () => {
      await clientePostgreSQL.cerrar();
      assert.equal((await repositorioUsuarios.listar()).length, 2);
    });

    it('una consulta con error no deja la conexion inutilizable', async () => {
      await assert.rejects(clientePostgreSQL.consultar('SELECT * FROM "TablaQueNoExiste"'), ErrorBaseDeDatosNoDisponible);
      assert.equal((await repositorioUsuarios.listar()).length, 2);
    });

    it('las consultas concurrentes comparten el pool sin mezclarse', async () => {
      const resultados = await Promise.all(Array.from({ length: 20 }, () => repositorioCategorias.listar()));
      assert.ok(resultados.every((categorias) => categorias.length === 2));
    });
  });
});
