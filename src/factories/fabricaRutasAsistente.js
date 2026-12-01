import { Router } from 'express';
import {
  esquemaCalificarRespuestaAsistente,
  esquemaIdIncidente,
  esquemaSolicitarAsistencia,
} from '../utils/esquemas.js';
import { envolverAsincrono } from '../utils/manejadorErrores.js';
import { validarSolicitud } from '../utils/validador.js';

export function crearRutasAsistente({ servicioAsistente }) {
  const enrutador = Router();

  enrutador.post('/incidentes/:idIncidente/asistencias', validarSolicitud(esquemaSolicitarAsistencia), envolverAsincrono(async (req, res) => {
    res.status(201).json(await servicioAsistente.solicitarAsistencia({ ...req.params, ...req.body }));
  }));

  enrutador.get('/incidentes/:idIncidente/asistencias', validarSolicitud(esquemaIdIncidente), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioAsistente.obtenerHistorial(req.params));
  }));

  enrutador.post('/respuestas/:idRespuestaAsistente/calificaciones', validarSolicitud(esquemaCalificarRespuestaAsistente), envolverAsincrono(async (req, res) => {
    res.status(201).json(await servicioAsistente.calificarRespuesta({ ...req.params, ...req.body }));
  }));

  return enrutador;
}
