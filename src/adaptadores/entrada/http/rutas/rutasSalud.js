/**
 * Rutas de verificacion: GET /api/salud (no usa base de datos) y GET /api/salud/base-datos (responde 503 si MySQL no esta disponible).
 *
 * Responsable: Dev3 | Historia ClickUp: 1.8.2 | Transversal
 */

import { Router } from 'express';
import { traducirErrorBaseDatos } from '../../../salida/persistencia/mysql/traductorErroresMySql.js';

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
