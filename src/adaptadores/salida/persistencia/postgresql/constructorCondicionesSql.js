export class ConstructorCondicionesSql {
  constructor(parametrosIniciales = []) {
    this.condiciones = [];
    this.parametros = [...parametrosIniciales];
  }

  agregar(fragmentoConMarcador, valor) {
    if (valor === undefined || valor === null || valor === '') return this;
    this.parametros.push(valor);
    const posicion = this.parametros.length;
    this.condiciones.push(fragmentoConMarcador.replaceAll('?', `$${posicion}`));
    return this;
  }

  clausulaWhere() {
    return this.condiciones.length > 0 ? `WHERE ${this.condiciones.join(' AND ')}` : '';
  }
}

export function escaparPatronLike(texto) {
  return String(texto).replace(/[\\%_]/g, (caracter) => `\\${caracter}`);
}
