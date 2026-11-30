/**
 * ADAPTADOR DE ENTRADA (HTTP). Define las rutas y conecta cada una con su esquema de validacion y su controlador.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 */

import { Router } from 'express';
import { validarEsquema } from '../middlewares/validarEsquema.js';
import { esquemaCalificarRespuestaAsistente } from '../esquemasValidacion/esquemaCalificarRespuestaAsistente.js';

export function crearRutasCalificaciones({ controladorCalificaciones }) {
  const enrutador = Router();
  enrutador.post('/respuestas/:idRespuestaAsistente/calificaciones', validarEsquema(esquemaCalificarRespuestaAsistente), controladorCalificaciones.calificar);
  return enrutador;
}
