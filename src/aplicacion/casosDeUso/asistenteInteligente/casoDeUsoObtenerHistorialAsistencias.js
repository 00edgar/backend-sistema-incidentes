/**
 * CASO DE USO. Historial de consultas de un incidente con sus fuentes. Orquesta reglas de dominio y puertos; no conoce Express ni MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.1 | RF08
 *
 * TODO: Implementar ejecutar(entrada). Hoy responde 501 (no implementado).
 */

import { ErrorNoImplementado } from '../../../dominio/errores/errorNoImplementado.js';

export class CasoDeUsoObtenerHistorialAsistencias {
  constructor({ repositorioIncidentes, repositorioConsultasAsistente }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioConsultasAsistente = repositorioConsultasAsistente;
  }

  async ejecutar(entrada) {
    throw new ErrorNoImplementado('CasoDeUsoObtenerHistorialAsistencias.ejecutar');
  }
}
