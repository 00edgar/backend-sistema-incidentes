/**
 * CASO DE USO. Historial de consultas de un incidente con sus fuentes. Orquesta reglas de dominio y puertos; no conoce Express ni MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.1 | RF08
 *
 * TODO: Implementar ejecutar(entrada). Hoy responde 501 (no implementado).
 */

import { ErrorNoEncontrado } from '../../../dominio/errores/errorNoEncontrado.js';

export class CasoDeUsoObtenerHistorialAsistencias {
  constructor({ repositorioIncidentes, repositorioConsultasAsistente }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioConsultasAsistente = repositorioConsultasAsistente;
  }

  async ejecutar(entrada) {
    const incidente = await this.repositorioIncidentes.obtenerPorId(entrada.idIncidente);
    if (!incidente) {
      throw new ErrorNoEncontrado('El incidente solicitado no existe.');
    }

    return this.repositorioConsultasAsistente.listarPorIncidente(entrada.idIncidente);
  }
}
