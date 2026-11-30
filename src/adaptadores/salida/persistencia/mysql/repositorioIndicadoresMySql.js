/**
 * ADAPTADOR DE SALIDA. Implementa PuertoRepositorioIndicadores con MySQL (mysql2). Los calculos deben salir de SQL real, nunca del asistente.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.4 / 2.5 | RF06, RF07
 */

import { PuertoRepositorioIndicadores } from '../../../../aplicacion/puertos/salida/puertoRepositorioIndicadores.js';
import { ErrorNoImplementado } from '../../../../dominio/errores/errorNoImplementado.js';

export class RepositorioIndicadoresMySql extends PuertoRepositorioIndicadores {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async totalPorPeriodo(filtros) {
    // TODO: Ejecutar la consulta real (ver analitica/consultasIndicadores.sql del repositorio base-datos-sistema-incidentes) con this.clienteMySql.consultar.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.totalPorPeriodo');
  }

  async distribucionPorCategoria(filtros) {
    // TODO: Consulta real con porcentajes.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.distribucionPorCategoria');
  }

  async tendenciaTemporal(filtros) {
    // TODO: Consulta real agrupada por dia o semana.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.tendenciaTemporal');
  }

  async tasaResolucion(filtros) {
    // TODO: Resueltos sobre total.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.tasaResolucion');
  }

  async tiempoPromedioResolucionPorCategoria(filtros) {
    // TODO: Promedio de (fechaCierre - fechaCreacion) por categoria.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.tiempoPromedioResolucionPorCategoria');
  }

  async categoriaMasRecurrente(filtros) {
    // TODO: Categoria con mas incidentes.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.categoriaMasRecurrente');
  }

  async distribucionPorPrioridad(filtros) {
    // TODO: Conteo por prioridad.
    // const filas = await this.clienteMySql.consultar(sentenciaSql, parametros);
    throw new ErrorNoImplementado('RepositorioIndicadoresMySql.distribucionPorPrioridad');
  }
}
