import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConstructorCondicionesSql, escaparPatronLike } from '../src/adaptadores/salida/persistencia/postgresql/constructorCondicionesSql.js';

describe('ConstructorCondicionesSql', () => {
  it('sin filtros no genera clausula WHERE', () => {
    const constructor = new ConstructorCondicionesSql().agregar('"estado" = ?', undefined).agregar('"x" = ?', null).agregar('"y" = ?', '');
    assert.equal(constructor.clausulaWhere(), '');
    assert.deepEqual(constructor.parametros, []);
  });

  it('numera los parametros en orden y une con AND', () => {
    const constructor = new ConstructorCondicionesSql().agregar('"idCategoria" = ?', 3).agregar('"estado" = ?', 'Abierto');
    assert.equal(constructor.clausulaWhere(), 'WHERE "idCategoria" = $1 AND "estado" = $2');
    assert.deepEqual(constructor.parametros, [3, 'Abierto']);
  });

  it('conserva el valor false como filtro valido', () => {
    const constructor = new ConstructorCondicionesSql().agregar('"verificado" = ?', false);
    assert.equal(constructor.clausulaWhere(), 'WHERE "verificado" = $1');
    assert.deepEqual(constructor.parametros, [false]);
  });

  it('un mismo marcador repetido usa la misma posicion', () => {
    const constructor = new ConstructorCondicionesSql().agregar('("a" ILIKE ? OR "b" ILIKE ?)', '%x%');
    assert.equal(constructor.clausulaWhere(), 'WHERE ("a" ILIKE $1 OR "b" ILIKE $1)');
    assert.deepEqual(constructor.parametros, ['%x%']);
  });

  it('continua la numeracion despues de parametros iniciales', () => {
    const constructor = new ConstructorCondicionesSql(['a']).agregar('"x" = ?', 1);
    assert.equal(constructor.clausulaWhere(), 'WHERE "x" = $2');
  });

  it('nunca incrusta el valor dentro del texto SQL', () => {
    const constructor = new ConstructorCondicionesSql().agregar('"titulo" = ?', "'; DROP TABLE \"Incidente\"; --");
    assert.equal(constructor.clausulaWhere().includes('DROP'), false);
  });
});

describe('escaparPatronLike', () => {
  it('escapa los comodines de LIKE', () => {
    assert.equal(escaparPatronLike('50%_\\'), '50\\%\\_\\\\');
  });
});
