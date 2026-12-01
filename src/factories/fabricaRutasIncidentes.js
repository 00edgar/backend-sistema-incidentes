import { Router } from 'express';
import {
  esquemaActualizarEstadoIncidente,
  esquemaCrearIncidente,
  esquemaFiltrosIncidentes,
  esquemaIdIncidente,
} from '../utils/esquemas.js';
import { envolverAsincrono } from '../utils/manejadorErrores.js';
import { validarSolicitud } from '../utils/validador.js';

export function crearRutasIncidentes({ servicioIncidentes }) {
  const enrutador = Router();

  enrutador.post('/incidentes', validarSolicitud(esquemaCrearIncidente), envolverAsincrono(async (req, res) => {
    res.status(201).json(await servicioIncidentes.registrar(req.body));
  }));

  enrutador.get('/incidentes', validarSolicitud(esquemaFiltrosIncidentes), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioIncidentes.listar(req.query));
  }));

  enrutador.get('/incidentes/:idIncidente', validarSolicitud(esquemaIdIncidente), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioIncidentes.obtenerPorId(req.params));
  }));

  enrutador.patch('/incidentes/:idIncidente/estado', validarSolicitud(esquemaActualizarEstadoIncidente), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioIncidentes.actualizarEstado({ ...req.params, ...req.body }));
  }));

  return enrutador;
}
