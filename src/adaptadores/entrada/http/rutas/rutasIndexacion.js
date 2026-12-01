import { Router } from 'express';
import { validarEsquema } from '../middlewares/validarEsquema.js';
import { esquemaSolicitarIndexacion } from '../esquemasValidacion/esquemaSolicitarIndexacion.js';

export function crearRutasIndexacion({ controladorIndexacion }) {
  const enrutador = Router();
  enrutador.post('/articulos/indexacion', validarEsquema(esquemaSolicitarIndexacion), controladorIndexacion.solicitarIndexacion);
  return enrutador;
}
