import cors from 'cors';
import express from 'express';
import { crearRutasArticulos } from '../routes/rutasArticulos.js';
import { crearRutasAsistente } from '../routes/rutasAsistente.js';
import { crearRutasCatalogos } from '../routes/rutasCatalogos.js';
import { crearRutasIncidentes } from '../routes/rutasIncidentes.js';
import { crearRutasIndicadores } from '../routes/rutasIndicadores.js';
import { crearRutasSalud } from '../routes/rutasSalud.js';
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
