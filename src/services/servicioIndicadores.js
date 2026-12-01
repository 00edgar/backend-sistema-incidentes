export class ServicioIndicadores {
  constructor({ repositorioIndicadores }) {
    this.repositorioIndicadores = repositorioIndicadores;
  }

  totalPorPeriodo(filtros) {
    return this.repositorioIndicadores.totalPorPeriodo(filtros);
  }

  distribucionPorCategoria(filtros) {
    return this.repositorioIndicadores.distribucionPorCategoria(filtros);
  }

  tendenciaTemporal(filtros) {
    return this.repositorioIndicadores.tendenciaTemporal(filtros);
  }

  tasaResolucion(filtros) {
    return this.repositorioIndicadores.tasaResolucion(filtros);
  }

  tiempoPromedioResolucion(filtros) {
    return this.repositorioIndicadores.tiempoPromedioResolucionPorCategoria(filtros);
  }

  categoriaMasRecurrente(filtros) {
    return this.repositorioIndicadores.categoriaMasRecurrente(filtros);
  }

  distribucionPorPrioridad(filtros) {
    return this.repositorioIndicadores.distribucionPorPrioridad(filtros);
  }
}
