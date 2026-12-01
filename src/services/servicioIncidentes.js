import { ErrorConflictoDeDatos, ErrorNoEncontrado, ErrorReglaDeNegocio } from '../models/errores.js';
import { TRANSICIONES_PERMITIDAS, esTransicionPermitida } from '../models/reglas.js';

export class ServicioIncidentes {
  constructor({ repositorioIncidentes, repositorioUsuarios, repositorioCategorias }) {
    this.repositorioIncidentes = repositorioIncidentes;
    this.repositorioUsuarios = repositorioUsuarios;
    this.repositorioCategorias = repositorioCategorias;
  }

  async registrar(entrada) {
    if (!await this.repositorioCategorias.obtenerPorId(entrada.idCategoria)) {
      throw new ErrorNoEncontrado('La categoria indicada no existe.');
    }
    if (!await this.repositorioUsuarios.obtenerPorId(entrada.idUsuarioResponsable)) {
      throw new ErrorNoEncontrado('El usuario responsable indicado no existe.');
    }
    return this.repositorioIncidentes.crear(entrada);
  }

  listar(filtros) {
    return this.repositorioIncidentes.listar(filtros);
  }

  async obtenerPorId({ idIncidente }) {
    return this.exigirIncidente(idIncidente);
  }

  async actualizarEstado({ idIncidente, estado }) {
    const incidente = await this.exigirIncidente(idIncidente);
    if (!esTransicionPermitida(incidente.estado, estado)) {
      throw new ErrorReglaDeNegocio(
        `No se puede cambiar un incidente de ${incidente.estado} a ${estado}.`,
        { estadoActual: incidente.estado, transicionesPermitidas: TRANSICIONES_PERMITIDAS[incidente.estado] },
      );
    }
    const actualizado = await this.repositorioIncidentes.actualizarEstado(idIncidente, estado, incidente.estado);
    if (!actualizado) throw new ErrorConflictoDeDatos('El incidente cambio de estado mientras se procesaba la solicitud.');
    return actualizado;
  }

  async exigirIncidente(idIncidente) {
    const incidente = await this.repositorioIncidentes.obtenerPorId(idIncidente);
    if (!incidente) throw new ErrorNoEncontrado('El incidente solicitado no existe.');
    return incidente;
  }
}
