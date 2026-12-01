/**
 * CASO DE USO. Indicador 5. Orquesta reglas de dominio y puertos; no conoce Express ni MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.5.1 | RF06, RF07
 *
 * TODO: Implementar ejecutar(entrada). Hoy responde 501 (no implementado).
 */

export class CasoDeUsoObtenerTiempoPromedioResolucion {
  constructor({ repositorioIndicadores }) {
    this.repositorioIndicadores = repositorioIndicadores;
  }

  async ejecutar(entrada) {
    return this.repositorioIndicadores.tiempoPromedioResolucionPorCategoria(entrada);
  }
}
