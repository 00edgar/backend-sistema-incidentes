import { pathToFileURL } from 'node:url';

export const IDENTIFICADOR_CREDENCIAL_POSTGRES = 'postgresIncidentes';
export const NOMBRE_CREDENCIAL_POSTGRES = 'PostgreSQL incidentes';

export function armarCredencialPostgres(urlBaseDatos) {
  if (!urlBaseDatos) {
    throw new Error('Definir DATABASE_URL en .env');
  }
  const url = new URL(urlBaseDatos);
  if (!['postgresql:', 'postgres:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL debe usar el protocolo postgresql://');
  }
  const nombreBaseDatos = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!nombreBaseDatos) {
    throw new Error('DATABASE_URL debe incluir el nombre de la base de datos');
  }
  return [
    {
      id: IDENTIFICADOR_CREDENCIAL_POSTGRES,
      name: NOMBRE_CREDENCIAL_POSTGRES,
      type: 'postgres',
      data: {
        host: url.hostname,
        port: Number(url.port || 5432),
        database: nombreBaseDatos,
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        ssl: 'disable',
        allowUnauthorizedCerts: false,
        maxConnections: 10,
        sshTunnel: false,
      },
    },
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.stdout.write(JSON.stringify(armarCredencialPostgres(process.env.DATABASE_URL)));
}
