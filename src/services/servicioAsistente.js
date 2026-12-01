import { ESTADOS_CONSULTA_ASISTENTE } from '../models/constantes.js';
import {
  ErrorConflictoDeDatos, ErrorDeValidacion, ErrorNoEncontrado,
} from '../models/errores.js';
import { esArticuloElegibleComoFuente, validarPuntuacion } from '../models/reglas.js';

const LONGITUD_MAXIMA_DESCRIPCION_FLUJO = 4000;
const MENSAJE_SIN_RESULTADOS = 'No hay informacion suficiente en la base de conocimiento para orientar este incidente.';

function armarDescripcionParaFlujo(incidente, pregunta) {
  return `${incidente.titulo}. ${incidente.descripcion}\n${pregunta}`.slice(0, LONGITUD_MAXIMA_DESCRIPCION_FLUJO);
}

function armarTextoRespuesta({ solucionSugerida, pasos }) {
  return [solucionSugerida, ...pasos.map((paso, posicion) => `${posicion + 1}. ${paso}`)].join('\n');
}

export class ServicioAsistente {
  constructor({
    repositorioIncidentes,
    repositorioConsultasAsistente,
    repositorioArticulos,
    repositorioCalificaciones,
    asistenteRag,
    configuracionAsistente,
  }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioConsultasAsistente = repositorioConsultasAsistente;
    this.repositorioArticulos = repositorioArticulos;
    this.repositorioCalificaciones = repositorioCalificaciones;
    this.asistenteRag = asistenteRag;
    this.configuracionAsistente = configuracionAsistente;
  }

  async solicitarAsistencia({ idIncidente, pregunta }) {
    const incidente = await this.repositorioIncidentes.obtenerPorId(idIncidente);
    if (!incidente) throw new ErrorNoEncontrado('El incidente solicitado no existe.');

    const consulta = await this.repositorioConsultasAsistente.crearPendiente({ idIncidente, pregunta });
    const { umbralSimilitud, limiteMaximoFuentes, limiteMinimoFuentes } = this.configuracionAsistente;

    let orientacion;
    try {
      orientacion = await this.asistenteRag.solicitarOrientacion({
        idConsulta: consulta.id,
        idIncidente,
        descripcion: armarDescripcionParaFlujo(incidente, pregunta),
        umbralSimilitud,
        limiteResultados: limiteMaximoFuentes,
      });
    } catch (error) {
      await this.repositorioConsultasAsistente.actualizarEstado(consulta.id, ESTADOS_CONSULTA_ASISTENTE.ERROR);
      throw error;
    }

    const fuentesElegibles = orientacion.estado === ESTADOS_CONSULTA_ASISTENTE.RESPONDIDA
      ? await this.filtrarFuentesElegibles(orientacion.fuentes)
      : [];

    if (orientacion.estado !== ESTADOS_CONSULTA_ASISTENTE.RESPONDIDA || fuentesElegibles.length < limiteMinimoFuentes) {
      await this.repositorioConsultasAsistente.actualizarEstado(consulta.id, ESTADOS_CONSULTA_ASISTENTE.SIN_RESULTADOS);
      return {
        idConsulta: consulta.id,
        idIncidente,
        estado: ESTADOS_CONSULTA_ASISTENTE.SIN_RESULTADOS,
        mensaje: orientacion.mensaje ?? MENSAJE_SIN_RESULTADOS,
        respuesta: null,
        fuentes: [],
      };
    }

    try {
      const { id: idRespuesta } = await this.repositorioConsultasAsistente.registrarRespuesta({
        idConsulta: consulta.id,
        respuesta: armarTextoRespuesta(orientacion),
        fuentes: fuentesElegibles.map(({ idArticulo, similitud }) => ({ idArticulo, similitud })),
      });
      return {
        idConsulta: consulta.id,
        idIncidente,
        estado: ESTADOS_CONSULTA_ASISTENTE.RESPONDIDA,
        respuesta: {
          id: idRespuesta,
          solucionSugerida: orientacion.solucionSugerida,
          pasos: orientacion.pasos,
        },
        fuentes: fuentesElegibles.map(({ idArticulo, titulo, similitud }) => ({
          idArticulo,
          tituloArticulo: titulo,
          similitud,
          porcentajeSimilitud: Number((similitud * 100).toFixed(2)),
        })),
      };
    } catch (error) {
      await this.repositorioConsultasAsistente.actualizarEstado(consulta.id, ESTADOS_CONSULTA_ASISTENTE.ERROR);
      throw error;
    }
  }

  async filtrarFuentesElegibles(fuentes) {
    const idsSinRepetir = [...new Set(fuentes.map(({ idArticulo }) => idArticulo))];
    const articulos = await this.repositorioArticulos.obtenerElegiblesComoFuente(idsSinRepetir);
    const articulosElegibles = new Map(articulos.filter(esArticuloElegibleComoFuente).map((articulo) => [articulo.id, articulo]));
    const fuentesVistas = new Set();
    const resultado = [];
    for (const { idArticulo, similitud } of [...fuentes].sort((a, b) => b.similitud - a.similitud)) {
      const articulo = articulosElegibles.get(idArticulo);
      if (!articulo || fuentesVistas.has(idArticulo)) continue;
      fuentesVistas.add(idArticulo);
      resultado.push({ idArticulo, titulo: articulo.titulo, similitud });
    }
    return resultado;
  }

  async obtenerHistorial(entrada) {
    const incidente = await this.repositorioIncidentes.obtenerPorId(entrada.idIncidente);
    if (!incidente) {
      throw new ErrorNoEncontrado('El incidente solicitado no existe.');
    }
    return this.repositorioConsultasAsistente.listarPorIncidente(entrada.idIncidente);
  }

  async calificarRespuesta(entrada) {
    const idRespuestaAsistente = entrada.idRespuestaAsistente ?? entrada.respuestaId;
    const puntuacion = validarPuntuacion(entrada.puntuacion);
    if (entrada.comentario !== undefined && typeof entrada.comentario !== 'string') {
      throw new ErrorDeValidacion('comentario debe ser texto.');
    }
    const comentarioLimpio = entrada.comentario?.trim();
    if (comentarioLimpio && comentarioLimpio.length > 500) {
      throw new ErrorDeValidacion('comentario no puede superar 500 caracteres.');
    }
    if (!await this.repositorioCalificaciones.respuestaExiste(idRespuestaAsistente)) {
      throw new ErrorNoEncontrado('La respuesta del asistente no existe.');
    }
    if (await this.repositorioCalificaciones.obtenerPorRespuesta(idRespuestaAsistente)) {
      throw new ErrorConflictoDeDatos('La respuesta ya tiene una calificacion.');
    }
    return this.repositorioCalificaciones.crear({
      idRespuestaAsistente,
      puntuacion,
      comentario: comentarioLimpio || null,
    });
  }
}
