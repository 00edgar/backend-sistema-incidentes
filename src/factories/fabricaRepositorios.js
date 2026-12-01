import { RepositorioArticulos } from '../repositories/repositorioArticulos.js';
import { RepositorioCalificaciones } from '../repositories/repositorioCalificaciones.js';
import { RepositorioCategorias } from '../repositories/repositorioCategorias.js';
import { RepositorioConsultasAsistente } from '../repositories/repositorioConsultasAsistente.js';
import { RepositorioIncidentes } from '../repositories/repositorioIncidentes.js';
import { RepositorioIndicadores } from '../repositories/repositorioIndicadores.js';
import { RepositorioUsuarios } from '../repositories/repositorioUsuarios.js';

export function crearRepositorios(clienteMySql) {
  return {
    repositorioIncidentes: new RepositorioIncidentes({ clienteMySql }),
    repositorioUsuarios: new RepositorioUsuarios({ clienteMySql }),
    repositorioCategorias: new RepositorioCategorias({ clienteMySql }),
    repositorioArticulos: new RepositorioArticulos({ clienteMySql }),
    repositorioConsultasAsistente: new RepositorioConsultasAsistente({ clienteMySql }),
    repositorioCalificaciones: new RepositorioCalificaciones({ clienteMySql }),
    repositorioIndicadores: new RepositorioIndicadores({ clienteMySql }),
  };
}
