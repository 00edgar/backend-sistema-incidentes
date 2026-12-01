-- Responsable: Dev2 | Historia ClickUp: 1.7.1 | RF01, RF06
-- Datos iniciales sinteticos: 5 categorias y 10 usuarios.
-- Los datos son exclusivamente de prueba y permiten repetir la carga con INSERT IGNORE.

INSERT IGNORE INTO categorias (nombre, descripcion) VALUES
  ('Software', 'Problemas de aplicaciones y sistemas de software'),
  ('Hardware', 'Fallas de equipos fisicos y dispositivos'),
  ('Conectividad', 'Problemas de red, internet y comunicaciones'),
  ('Aplicaciones', 'Errores funcionales de aplicaciones internas'),
  ('Servicios Informaticos', 'Solicitudes generales de soporte e infraestructura');

INSERT IGNORE INTO usuarios (nombre, correo, area) VALUES
  ('Ana Torres', 'ana.torres@incidentes.local', 'Sistemas'),
  ('Luis Perez', 'luis.perez@incidentes.local', 'Infraestructura'),
  ('Maria Rojas', 'maria.rojas@incidentes.local', 'Aplicaciones'),
  ('Carlos Diaz', 'carlos.diaz@incidentes.local', 'Mesa de ayuda'),
  ('Sofia Mora', 'sofia.mora@incidentes.local', 'Redes'),
  ('Juan Vega', 'juan.vega@incidentes.local', 'Bases de datos'),
  ('Laura Cruz', 'laura.cruz@incidentes.local', 'Seguridad'),
  ('Pedro Leon', 'pedro.leon@incidentes.local', 'Hardware'),
  ('Elena Soto', 'elena.soto@incidentes.local', 'Desarrollo'),
  ('Diego Ruiz', 'diego.ruiz@incidentes.local', 'Operaciones');
