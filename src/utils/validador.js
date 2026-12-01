import { ErrorDeValidacion } from '../models/errores.js';

const FALTANTE = Symbol('faltante');

function estaVacio(valor) {
  return valor === undefined || valor === null;
}

function aNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor);
  return Number.NaN;
}

export function entero({ obligatorio = true, positivo = false, minimo, maximo, convertir = true, mensaje } = {}) {
  return (valor, campo) => {
    if (estaVacio(valor)) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    const numero = convertir ? aNumero(valor) : valor;
    if (typeof numero !== 'number' || !Number.isInteger(numero)) {
      return { error: mensaje ?? `${campo} debe ser un numero entero.` };
    }
    if (positivo && numero <= 0) return { error: mensaje ?? `${campo} debe ser un entero positivo.` };
    if (minimo !== undefined && numero < minimo) return { error: mensaje ?? `${campo} debe ser mayor o igual a ${minimo}.` };
    if (maximo !== undefined && numero > maximo) return { error: mensaje ?? `${campo} debe ser menor o igual a ${maximo}.` };
    return { valor: numero };
  };
}

export function texto({ obligatorio = true, minimo = 1, maximo, mensaje } = {}) {
  return (valor, campo) => {
    if (valor === undefined || valor === null) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    if (typeof valor !== 'string') return { error: mensaje ?? `${campo} debe ser texto.` };
    const limpio = valor.trim();
    if (limpio.length < minimo) {
      return { error: minimo === 1 ? `${campo} no puede estar vacio.` : `${campo} debe tener al menos ${minimo} caracteres.` };
    }
    if (maximo !== undefined && limpio.length > maximo) return { error: `${campo} no puede superar ${maximo} caracteres.` };
    return { valor: limpio };
  };
}

export function opcion(valoresPermitidos, { obligatorio = true, ignorarMayusculas = false, mensaje } = {}) {
  return (valor, campo) => {
    if (estaVacio(valor)) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    const encontrado = valoresPermitidos.find((permitido) => (
      ignorarMayusculas && typeof valor === 'string'
        ? permitido.toLowerCase() === valor.toLowerCase()
        : permitido === valor
    ));
    if (encontrado === undefined) {
      return { error: mensaje ?? `${campo} debe ser uno de: ${valoresPermitidos.join(', ')}.` };
    }
    return { valor: encontrado };
  };
}

export function booleano({ obligatorio = true } = {}) {
  return (valor, campo) => {
    if (estaVacio(valor)) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    if (valor === true || valor === 'true') return { valor: true };
    if (valor === false || valor === 'false') return { valor: false };
    return { error: `${campo} debe ser verdadero o falso.` };
  };
}

export function fecha({ obligatorio = false } = {}) {
  return (valor, campo) => {
    if (estaVacio(valor)) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return { error: `${campo} debe tener formato YYYY-MM-DD.` };
    }
    const [anio, mes, dia] = valor.split('-').map(Number);
    const calendario = new Date(Date.UTC(anio, mes - 1, dia));
    const esValida = calendario.getUTCFullYear() === anio && calendario.getUTCMonth() === mes - 1 && calendario.getUTCDate() === dia;
    return esValida ? { valor } : { error: `${campo} no es una fecha valida.` };
  };
}

export function listaDe(reglaElemento, { obligatorio = false, maximo } = {}) {
  return (valor, campo) => {
    if (valor === undefined || valor === null) {
      return obligatorio ? { error: `${campo} es obligatorio.` } : { valor: FALTANTE };
    }
    if (!Array.isArray(valor)) return { error: `${campo} debe ser una lista.` };
    if (maximo !== undefined && valor.length > maximo) return { error: `${campo} no puede tener mas de ${maximo} elementos.` };
    const resultado = [];
    for (let posicion = 0; posicion < valor.length; posicion += 1) {
      const elemento = reglaElemento(valor[posicion], `${campo}.${posicion}`);
      if (elemento.error) return { error: elemento.error, campo: `${campo}.${posicion}` };
      resultado.push(elemento.valor);
    }
    return { valor: resultado };
  };
}

export function validar(datos, reglas, { conservarOtros = false, verificar } = {}) {
  const origen = datos !== null && typeof datos === 'object' ? datos : {};
  const detalles = [];
  const limpio = conservarOtros ? { ...origen } : {};
  for (const [campo, regla] of Object.entries(reglas)) {
    const resultado = regla(origen[campo], campo);
    if (resultado.error) {
      detalles.push({ campo: resultado.campo ?? campo, mensaje: resultado.error });
    } else if (resultado.valor !== FALTANTE) {
      limpio[campo] = resultado.valor;
    }
  }
  if (!detalles.length && verificar) {
    for (const problema of verificar(limpio)) detalles.push(problema);
  }
  if (detalles.length) throw new ErrorDeValidacion('Datos de entrada invalidos', detalles);
  return limpio;
}

export function validarSolicitud(esquemas) {
  return (req, res, next) => {
    try {
      for (const parte of ['params', 'query', 'body']) {
        if (!esquemas[parte]) continue;
        req[parte] = esquemas[parte](req[parte]);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
