import { Router } from 'express';
import { traducirErrorBaseDatos } from '../database/traductorErroresMySql.js';

export function crearRutasSalud({ verificarBaseDatos }) {
  const enrutador = Router();

  enrutador.get('/salud', (req, res) => {
    res.json({ estado: 'ok', servicio: 'backend-sistema-incidentes', fecha: new Date().toISOString() });
  });

  enrutador.get('/salud/base-datos', async (req, res, next) => {
    try {
      await verificarBaseDatos();
      res.json({ estado: 'ok', baseDatos: 'disponible', fecha: new Date().toISOString() });
    } catch (error) {
      next(traducirErrorBaseDatos(error));
    }
  });

  return enrutador;
}
