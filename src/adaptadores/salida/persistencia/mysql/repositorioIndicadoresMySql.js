/**
 * ADAPTADOR DE SALIDA. Implementa los indicadores con consultas parametrizadas de MySQL.
 *
 * Responsable: Dev2 | Historia ClickUp: 2.4 / 2.5 | RF06, RF07
 */

import { PuertoRepositorioIndicadores } from '../../../../aplicacion/puertos/salida/puertoRepositorioIndicadores.js';
import { ESTADOS_INCIDENTE } from '../../../../dominio/constantes/estadosIncidente.js';

function construirFiltroIncidentes(filtros = {}) {
  const condiciones = [];
  const parametros = [];

  if (filtros.fechaInicio) {
    condiciones.push('i.fechaCreacion >= ?');
    parametros.push(filtros.fechaInicio);
  }
  if (filtros.fechaFin) {
    condiciones.push('i.fechaCreacion < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(filtros.fechaFin);
  }
  if (filtros.categoriaId !== undefined) {
    condiciones.push('i.idCategoria = ?');
    parametros.push(filtros.categoriaId);
  }
  if (filtros.prioridad) {
    condiciones.push('i.prioridad = ?');
    parametros.push(filtros.prioridad);
  }

  return {
    sql: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

function convertirFechaSinHora(valor) {
  return valor instanceof Date ? valor.toISOString().slice(0, 10) : valor;
}

function convertirCantidad(fila, nombreCampo) {
  return Number(fila[nombreCampo] ?? 0);
}

export class RepositorioIndicadoresMySql extends PuertoRepositorioIndicadores {
  constructor({ clienteMySql }) {
    super();
    this.clienteMySql = clienteMySql;
  }

  async totalPorPeriodo(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const [fila] = await this.clienteMySql.consultar(
      `SELECT COUNT(*) AS totalIncidentes
       FROM incidentes i
       ${filtro.sql}`,
      filtro.parametros,
    );
    return { totalIncidentes: convertirCantidad(fila, 'totalIncidentes') };
  }

  async distribucionPorCategoria(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const filas = await this.clienteMySql.consultar(
      `WITH incidentesFiltrados AS (
         SELECT i.id, i.idCategoria
         FROM incidentes i
         ${filtro.sql}
       ),
       totalFiltrado AS (
         SELECT COUNT(*) AS total
         FROM incidentesFiltrados
       )
       SELECT
         c.id AS categoriaId,
         c.nombre,
         COUNT(i.id) AS cantidad,
         COALESCE(ROUND(COUNT(i.id) * 100.0 / NULLIF(t.total, 0), 2), 0) AS porcentaje
       FROM incidentesFiltrados i
       INNER JOIN categorias c ON c.id = i.idCategoria
       CROSS JOIN totalFiltrado t
       GROUP BY c.id, c.nombre, t.total
       ORDER BY cantidad DESC, c.id ASC`,
      filtro.parametros,
    );
    return filas.map((fila) => ({
      categoriaId: Number(fila.categoriaId),
      nombre: fila.nombre,
      cantidad: convertirCantidad(fila, 'cantidad'),
      porcentaje: Number(fila.porcentaje ?? 0),
    }));
  }

  async tendenciaTemporal(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    if (filtros.agrupacion === 'semana') {
      const filas = await this.clienteMySql.consultar(
        `SELECT
           YEARWEEK(i.fechaCreacion, 1) AS anioSemana,
           MIN(DATE(i.fechaCreacion)) AS inicioSemana,
           COUNT(*) AS cantidad
         FROM incidentes i
         ${filtro.sql}
         GROUP BY YEARWEEK(i.fechaCreacion, 1)
         ORDER BY anioSemana ASC`,
        filtro.parametros,
      );
      return filas.map((fila) => ({
        anioSemana: Number(fila.anioSemana),
        inicioSemana: convertirFechaSinHora(fila.inicioSemana),
        cantidad: convertirCantidad(fila, 'cantidad'),
      }));
    }

    const filas = await this.clienteMySql.consultar(
      `SELECT
         DATE(i.fechaCreacion) AS fecha,
         COUNT(*) AS cantidad
       FROM incidentes i
       ${filtro.sql}
       GROUP BY DATE(i.fechaCreacion)
       ORDER BY fecha ASC`,
      filtro.parametros,
    );
    return filas.map((fila) => ({
      fecha: convertirFechaSinHora(fila.fecha),
      cantidad: convertirCantidad(fila, 'cantidad'),
    }));
  }

  async tasaResolucion(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const filas = await this.clienteMySql.consultar(
      `SELECT
         COUNT(*) AS totalIncidentes,
         COALESCE(SUM(CASE WHEN i.estado IN (?, ?) THEN 1 ELSE 0 END), 0) AS incidentesResueltos,
         COALESCE(ROUND(
           SUM(CASE WHEN i.estado IN (?, ?) THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0),
           2
         ), 0) AS tasaResolucion
       FROM incidentes i
       ${filtro.sql}`,
      [
        ESTADOS_INCIDENTE.RESUELTO,
        ESTADOS_INCIDENTE.CERRADO,
        ESTADOS_INCIDENTE.RESUELTO,
        ESTADOS_INCIDENTE.CERRADO,
        ...filtro.parametros,
      ],
    );
    const [fila] = filas;
    return {
      totalIncidentes: convertirCantidad(fila, 'totalIncidentes'),
      incidentesResueltos: convertirCantidad(fila, 'incidentesResueltos'),
      tasaResolucion: Number(fila.tasaResolucion ?? 0),
    };
  }

  async tiempoPromedioResolucionPorCategoria(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const filas = await this.clienteMySql.consultar(
      `SELECT
         c.id AS categoriaId,
         c.nombre,
         COUNT(i.id) AS cantidad,
         ROUND(AVG(TIMESTAMPDIFF(SECOND, i.fechaCreacion, i.fechaCierre)) / 3600.0, 2) AS promedioHoras
       FROM incidentes i
       INNER JOIN categorias c ON c.id = i.idCategoria
       WHERE i.estado IN (?, ?)
         AND i.fechaCierre IS NOT NULL
         AND i.fechaCierre >= i.fechaCreacion
         ${filtro.sql ? `AND ${filtro.sql.slice(6)}` : ''}
       GROUP BY c.id, c.nombre
       ORDER BY promedioHoras DESC, c.id ASC`,
      [ESTADOS_INCIDENTE.RESUELTO, ESTADOS_INCIDENTE.CERRADO, ...filtro.parametros],
    );
    return filas.map((fila) => ({
      categoriaId: Number(fila.categoriaId),
      nombre: fila.nombre,
      cantidad: convertirCantidad(fila, 'cantidad'),
      promedioHoras: Number(fila.promedioHoras ?? 0),
    }));
  }

  async categoriaMasRecurrente(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const [fila] = await this.clienteMySql.consultar(
      `WITH incidentesFiltrados AS (
         SELECT i.id, i.idCategoria
         FROM incidentes i
         ${filtro.sql}
       ),
       totalFiltrado AS (
         SELECT COUNT(*) AS total
         FROM incidentesFiltrados
       )
       SELECT
         c.id AS categoriaId,
         c.nombre,
         COUNT(i.id) AS cantidad,
         ROUND(COUNT(i.id) * 100.0 / NULLIF(t.total, 0), 2) AS porcentaje
       FROM incidentesFiltrados i
       INNER JOIN categorias c ON c.id = i.idCategoria
       CROSS JOIN totalFiltrado t
       GROUP BY c.id, c.nombre, t.total
       ORDER BY cantidad DESC, c.id ASC
       LIMIT 1`,
      filtro.parametros,
    );
    if (!fila) return { categoriaId: null, nombre: null, cantidad: 0, porcentaje: 0 };
    return {
      categoriaId: Number(fila.categoriaId),
      nombre: fila.nombre,
      cantidad: convertirCantidad(fila, 'cantidad'),
      porcentaje: Number(fila.porcentaje ?? 0),
    };
  }

  async distribucionPorPrioridad(filtros) {
    const filtro = construirFiltroIncidentes(filtros);
    const filas = await this.clienteMySql.consultar(
      `WITH incidentesFiltrados AS (
         SELECT i.id, i.prioridad
         FROM incidentes i
         ${filtro.sql}
       ),
       totalFiltrado AS (
         SELECT COUNT(*) AS total
         FROM incidentesFiltrados
       )
       SELECT
         i.prioridad,
         COUNT(i.id) AS cantidad,
         COALESCE(ROUND(COUNT(i.id) * 100.0 / NULLIF(t.total, 0), 2), 0) AS porcentaje
       FROM incidentesFiltrados i
       CROSS JOIN totalFiltrado t
       GROUP BY i.prioridad, t.total
       ORDER BY cantidad DESC, i.prioridad ASC`,
      filtro.parametros,
    );
    return filas.map((fila) => ({
      prioridad: fila.prioridad,
      cantidad: convertirCantidad(fila, 'cantidad'),
      porcentaje: Number(fila.porcentaje ?? 0),
    }));
  }
}
