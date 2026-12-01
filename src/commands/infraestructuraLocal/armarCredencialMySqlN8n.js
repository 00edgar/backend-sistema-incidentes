import { pathToFileURL } from 'node:url';

export const IDENTIFICADOR_CREDENCIAL_MYSQL = 'mysqlIncidentes';
export const NOMBRE_CREDENCIAL_MYSQL = 'MySQL incidentes';

function exigirVariable(entorno, nombre) {
  const valor = entorno[nombre];
  if (valor === undefined || valor === '') {
    throw new Error(`Definir ${nombre} en .env`);
  }
  return valor;
}

export function armarCredencialMySql(entorno) {
  const puerto = Number(entorno.MYSQL_PUERTO || 3306);
  if (!Number.isInteger(puerto) || puerto <= 0) {
    throw new Error('MYSQL_PUERTO debe ser un entero positivo');
  }
  return [
    {
      id: IDENTIFICADOR_CREDENCIAL_MYSQL,
      name: NOMBRE_CREDENCIAL_MYSQL,
      type: 'mySql',
      data: {
        host: entorno.MYSQL_HOST || '127.0.0.1',
        port: puerto,
        database: exigirVariable(entorno, 'MYSQL_BASE_DATOS'),
        user: exigirVariable(entorno, 'MYSQL_USUARIO'),
        password: exigirVariable(entorno, 'MYSQL_CLAVE'),
        ssl: false,
        connectTimeout: Number(entorno.MYSQL_TIMEOUT_CONEXION_MILISEGUNDOS || 10000),
        sshTunnel: false,
      },
    },
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.stdout.write(JSON.stringify(armarCredencialMySql(process.env)));
}
