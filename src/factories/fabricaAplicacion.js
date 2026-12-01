import cors from 'cors';
import express from 'express';
import { crearRutasArticulos } from './fabricaRutasArticulos.js';
import { crearRutasAsistente } from './fabricaRutasAsistente.js';
import { crearRutasCatalogos } from './fabricaRutasCatalogos.js';
import { crearRutasIncidentes } from './fabricaRutasIncidentes.js';
import { crearRutasIndicadores } from './fabricaRutasIndicadores.js';
import { crearRutasSalud } from './fabricaRutasSalud.js';
import { manejadorErrores, rutaNoEncontrada } from '../utils/manejadorErrores.js';

export function crearAplicacion({ configuracion, servicios, verificarBaseDatos = async () => true }) {
  const aplicacion = express();
  aplicacion.use(cors({ origin: configuracion.origenPermitidoFrontend }));
  aplicacion.use(express.json());

  const api = express.Router();
  api.use(crearRutasSalud({ verificarBaseDatos }));
  api.use(crearRutasIncidentes(servicios));
  api.use(crearRutasCatalogos(servicios));
  api.use(crearRutasArticulos(servicios));
  api.use(crearRutasAsistente(servicios));
  api.use(crearRutasIndicadores(servicios));

  aplicacion.use('/api', api);
  aplicacion.use(rutaNoEncontrada);
  aplicacion.use(manejadorErrores);
  return aplicacion;
}
