export class ErrorControlado extends Error {
  constructor(mensaje, { codigoHttp = 500, codigoError = 'ERROR_CONTROLADO', detalles = null } = {}) {
    super(mensaje);
    this.name = this.constructor.name;
    this.codigoHttp = codigoHttp;
    this.codigoError = codigoError;
    this.detalles = detalles;
  }
}

export class ErrorDeValidacion extends ErrorControlado {
  constructor(mensaje = 'Los datos de entrada no son validos.', detalles = null) {
    super(mensaje, { codigoHttp: 400, codigoError: 'VALIDACION_FALLIDA', detalles });
  }
}

export class ErrorIntegridadDeDatos extends ErrorControlado {
  constructor(mensaje = 'Los datos no cumplen las restricciones de integridad.', detalles = null) {
    super(mensaje, { codigoHttp: 400, codigoError: 'INTEGRIDAD_DE_DATOS', detalles });
  }
}

export class ErrorNoEncontrado extends ErrorControlado {
  constructor(mensaje = 'El recurso solicitado no existe.', detalles = null) {
    super(mensaje, { codigoHttp: 404, codigoError: 'NO_ENCONTRADO', detalles });
  }
}

export class ErrorConflictoDeDatos extends ErrorControlado {
  constructor(mensaje = 'La operacion entra en conflicto con datos existentes.', detalles = null) {
    super(mensaje, { codigoHttp: 409, codigoError: 'CONFLICTO_DE_DATOS', detalles });
  }
}

export class ErrorReglaDeNegocio extends ErrorControlado {
  constructor(mensaje = 'La operacion viola una regla de negocio.', detalles = null) {
    super(mensaje, { codigoHttp: 409, codigoError: 'REGLA_DE_NEGOCIO', detalles });
  }
}

export class ErrorNoImplementado extends ErrorControlado {
  constructor(mensaje = 'Funcionalidad pendiente de programar.', detalles = null) {
    super(mensaje, { codigoHttp: 501, codigoError: 'NO_IMPLEMENTADO', detalles });
  }
}

export class ErrorServicioExterno extends ErrorControlado {
  constructor(mensaje = 'Fallo un servicio externo.', detalles = null) {
    super(mensaje, { codigoHttp: 502, codigoError: 'SERVICIO_EXTERNO', detalles });
  }
}

export class ErrorBaseDatosNoDisponible extends ErrorControlado {
  constructor(mensaje = 'La base de datos no esta disponible. Intente de nuevo en unos momentos.', detalles = null) {
    super(mensaje, { codigoHttp: 503, codigoError: 'BASE_DE_DATOS_NO_DISPONIBLE', detalles });
  }
}
