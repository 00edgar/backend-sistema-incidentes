import {
  LISTA_ESTADOS_ARTICULO,
  LISTA_ESTADOS_INCIDENTE,
  LISTA_MODOS_INDEXACION,
  LISTA_PRIORIDADES_INCIDENTE,
  MAXIMO_IDS_POR_SOLICITUD_INDEXACION,
  MODOS_INDEXACION,
  PUNTUACION_MAXIMA,
  PUNTUACION_MINIMA,
} from '../models/constantes.js';
import {
  booleano, entero, fecha, listaDe, opcion, texto, validar,
} from './validador.js';

const reglaId = (campo) => (datos) => validar(datos, { [campo]: entero({ positivo: true }) });

export const esquemaIdIncidente = { params: reglaId('idIncidente') };

export const esquemaActualizarEstadoIncidente = {
  params: reglaId('idIncidente'),
  body: (datos) => validar(datos, { estado: opcion(LISTA_ESTADOS_INCIDENTE) }),
};

export const esquemaCrearIncidente = {
  body: (datos) => validar(datos, {
    titulo: texto({ maximo: 160 }),
    descripcion: texto({ maximo: 4000 }),
    idCategoria: entero({ positivo: true }),
    prioridad: opcion(LISTA_PRIORIDADES_INCIDENTE),
    idUsuarioResponsable: entero({ positivo: true }),
  }),
};

export const esquemaFiltrosIncidentes = {
  query: (datos) => validar(datos, {
    idCategoria: entero({ obligatorio: false, positivo: true }),
    prioridad: opcion(LISTA_PRIORIDADES_INCIDENTE, { obligatorio: false }),
    estado: opcion(LISTA_ESTADOS_INCIDENTE, { obligatorio: false }),
    fechaDesde: fecha(),
    fechaHasta: fecha(),
  }, {
    verificar: ({ fechaDesde, fechaHasta }) => (
      fechaDesde && fechaHasta && fechaDesde > fechaHasta
        ? [{ campo: 'fechaDesde', mensaje: 'fechaDesde no puede ser posterior a fechaHasta.' }]
        : []
    ),
  }),
};

const reglasContenidoArticulo = () => ({
  titulo: texto({ maximo: 200 }),
  problema: texto(),
  sintomas: texto(),
  causa: texto(),
  solucion: texto(),
  verificado: booleano({ obligatorio: false }),
});

export const esquemaCrearArticulo = {
  body: (datos) => validar(datos, {
    ...reglasContenidoArticulo(),
    estado: opcion(LISTA_ESTADOS_ARTICULO, { obligatorio: false }),
  }),
};

export const esquemaEditarArticulo = {
  params: reglaId('idArticulo'),
  body: (datos) => validar(datos, reglasContenidoArticulo()),
};

export const esquemaFiltrosArticulos = {
  query: (datos) => validar(datos, {
    estado: opcion(LISTA_ESTADOS_ARTICULO, { obligatorio: false }),
    verificado: booleano({ obligatorio: false }),
    texto: texto({ obligatorio: false, maximo: 100 }),
  }),
};

export const esquemaCambiarEstadoArticulo = {
  params: reglaId('idArticulo'),
  body: (datos) => validar(datos, { estado: opcion(LISTA_ESTADOS_ARTICULO) }),
};

export const esquemaSolicitarIndexacion = {
  body: (datos) => validar(datos, {
    modo: opcion(LISTA_MODOS_INDEXACION),
    idsArticulos: listaDe(entero({ positivo: true }), { maximo: MAXIMO_IDS_POR_SOLICITUD_INDEXACION }),
  }, {
    verificar: ({ modo, idsArticulos }) => (
      modo === MODOS_INDEXACION.TODOS || (idsArticulos?.length ?? 0) > 0
        ? []
        : [{ campo: 'idsArticulos', mensaje: 'idsArticulos es obligatorio para este modo' }]
    ),
  }),
};

export const esquemaSolicitarAsistencia = {
  params: reglaId('idIncidente'),
  body: (datos) => validar(datos, { pregunta: texto({ maximo: 2000 }) }),
};

export const esquemaCalificarRespuestaAsistente = {
  params: reglaId('idRespuestaAsistente'),
  body: (datos) => validar(datos, {
    puntuacion: entero({
      convertir: false,
      minimo: PUNTUACION_MINIMA,
      maximo: PUNTUACION_MAXIMA,
      mensaje: 'puntuacion debe ser un numero entero entre 1 y 5.',
    }),
    comentario: texto({ obligatorio: false, minimo: 0, maximo: 500 }),
  }),
};

export const esquemaFiltrosIndicadores = {
  query: (datos) => validar(datos, {
    fechaInicio: fecha(),
    fechaFin: fecha(),
    categoriaId: entero({ obligatorio: false, positivo: true, mensaje: 'categoriaId debe ser un entero positivo.' }),
    prioridad: opcion(LISTA_PRIORIDADES_INCIDENTE, {
      obligatorio: false,
      ignorarMayusculas: true,
      mensaje: 'prioridad no pertenece a los valores validos del dominio.',
    }),
    agrupacion: opcion(['dia', 'semana'], { obligatorio: false, mensaje: 'agrupacion debe ser dia o semana.' }),
  }, {
    verificar: ({ fechaInicio, fechaFin }) => (
      fechaInicio && fechaFin && fechaInicio > fechaFin
        ? [{ campo: 'fechaInicio', mensaje: 'fechaInicio no puede ser posterior a fechaFin.' }]
        : []
    ),
  }),
};
