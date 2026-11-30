import { PuertoRepositorioIndicadores } from '../../../../aplicacion/puertos/salida/puertoRepositorioIndicadores.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioIndicadoresPostgreSQL extends PuertoRepositorioIndicadores {
  constructor({ clientePostgreSQL }) {
    super();
    this.clientePostgreSQL = clientePostgreSQL;
  }

  async totalPorPeriodo(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.totalPorPeriodo');
  }

  async distribucionPorCategoria(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.distribucionPorCategoria');
  }

  async tendenciaTemporal(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.tendenciaTemporal');
  }

  async tasaResolucion(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.tasaResolucion');
  }

  async tiempoPromedioResolucionPorCategoria(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.tiempoPromedioResolucionPorCategoria');
  }

  async categoriaMasRecurrente(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.categoriaMasRecurrente');
  }

  async distribucionPorPrioridad(filtros) {
    throw new ErrorNoImplementado('RepositorioIndicadoresPostgreSQL.distribucionPorPrioridad');
  }
}
