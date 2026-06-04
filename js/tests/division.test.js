const test = require('node:test');
const assert = require('node:assert');
const Div = require('../nucleo/division.js');

test('divisionSinSigno 147 / 11 en 8 bits = 13 resto 4 (Stallings)', () => {
  const r = Div.divisionSinSigno(147n, 11n, 8);
  assert.strictEqual(r.resultado, 13n);     // cociente
  assert.strictEqual(r.restoValor, 4n);     // resto
});

test('divisionSinSigno 13 / 3 en 4 bits = 4 resto 1', () => {
  const r = Div.divisionSinSigno(13n, 3n, 4);
  assert.strictEqual(r.resultado, 4n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionSinSigno 200 / 7 en 8 bits = 28 resto 4', () => {
  const r = Div.divisionSinSigno(200n, 7n, 8);
  assert.strictEqual(r.resultado, 28n);
  assert.strictEqual(r.restoValor, 4n);
});

test('divisionSinSigno por cero lanza error', () => {
  assert.throws(() => Div.divisionSinSigno(5n, 0n, 4));
});

test('divisionConSigno 7 / 3 en 5 bits = 2 resto 1', () => {
  const r = Div.divisionConSigno(7n, 3n, 5);
  assert.strictEqual(r.cocienteValor, 2n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionConSigno -7 / 3 en 5 bits = -2 resto -1', () => {
  const r = Div.divisionConSigno(-7n, 3n, 5);
  assert.strictEqual(r.cocienteValor, -2n);
  assert.strictEqual(r.restoValor, -1n);
});

test('divisionConSigno 7 / -3 en 5 bits = -2 resto 1', () => {
  const r = Div.divisionConSigno(7n, -3n, 5);
  assert.strictEqual(r.cocienteValor, -2n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionConSigno -7 / -3 en 5 bits = 2 resto -1', () => {
  const r = Div.divisionConSigno(-7n, -3n, 5);
  assert.strictEqual(r.cocienteValor, 2n);
  assert.strictEqual(r.restoValor, -1n);
});

test('divisionConSigno por cero lanza error', () => {
  assert.throws(() => Div.divisionConSigno(7n, 0n, 5));
});
