import { Router } from 'express';
import { esquemaFiltrosIndicadores } from '../utils/esquemas.js';
import { envolverAsincrono } from '../utils/manejadorErrores.js';
import { validarSolicitud } from '../utils/validador.js';

const INDICADORES = [
  ['/indicadores/total-por-periodo', 'totalPorPeriodo'],
  ['/indicadores/por-categoria', 'distribucionPorCategoria'],
  ['/indicadores/tendencia', 'tendenciaTemporal'],
  ['/indicadores/tasa-resolucion', 'tasaResolucion'],
  ['/indicadores/tiempo-promedio-resolucion', 'tiempoPromedioResolucion'],
  ['/indicadores/categoria-mas-recurrente', 'categoriaMasRecurrente'],
  ['/indicadores/por-prioridad', 'distribucionPorPrioridad'],
];

export function crearRutasIndicadores({ servicioIndicadores }) {
  const enrutador = Router();

  for (const [ruta, indicador] of INDICADORES) {
    enrutador.get(ruta, validarSolicitud(esquemaFiltrosIndicadores), envolverAsincrono(async (req, res) => {
      res.status(200).json(await servicioIndicadores[indicador](req.query));
    }));
  }

  return enrutador;
}
