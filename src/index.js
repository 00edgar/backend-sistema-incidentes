import { cargarConfiguracion } from './config/variablesEntorno.js';
import { crearServidor } from './factories/fabricaServidor.js';

const configuracion = cargarConfiguracion();
const { apagarOrdenadamente } = crearServidor(configuracion);

process.on('SIGINT', () => apagarOrdenadamente('SIGINT'));
process.on('SIGTERM', () => apagarOrdenadamente('SIGTERM'));
