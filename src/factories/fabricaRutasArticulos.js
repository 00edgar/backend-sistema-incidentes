import { Router } from 'express';
import {
  esquemaCambiarEstadoArticulo,
  esquemaCrearArticulo,
  esquemaEditarArticulo,
  esquemaFiltrosArticulos,
  esquemaSolicitarIndexacion,
} from '../utils/esquemas.js';
import { envolverAsincrono } from '../utils/manejadorErrores.js';
import { validarSolicitud } from '../utils/validador.js';

export function crearRutasArticulos({ servicioArticulos }) {
  const enrutador = Router();

  enrutador.get('/articulos', validarSolicitud(esquemaFiltrosArticulos), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioArticulos.listar(req.query));
  }));

  enrutador.post('/articulos', validarSolicitud(esquemaCrearArticulo), envolverAsincrono(async (req, res) => {
    res.status(201).json(await servicioArticulos.crear(req.body));
  }));

  enrutador.post('/articulos/indexacion', validarSolicitud(esquemaSolicitarIndexacion), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioArticulos.solicitarIndexacion(req.body));
  }));

  enrutador.put('/articulos/:idArticulo', validarSolicitud(esquemaEditarArticulo), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioArticulos.editar({ ...req.params, ...req.body }));
  }));

  enrutador.patch('/articulos/:idArticulo/estado', validarSolicitud(esquemaCambiarEstadoArticulo), envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioArticulos.cambiarEstado({ ...req.params, ...req.body }));
  }));

  return enrutador;
}
