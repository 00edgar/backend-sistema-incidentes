import { Router } from 'express';
import { envolverAsincrono } from '../utils/manejadorErrores.js';

export function crearRutasCatalogos({ servicioCatalogos }) {
  const enrutador = Router();

  enrutador.get('/usuarios', envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioCatalogos.listarUsuarios());
  }));

  enrutador.get('/categorias', envolverAsincrono(async (req, res) => {
    res.status(200).json(await servicioCatalogos.listarCategorias());
  }));

  return enrutador;
}
