const test = require('node:test');
const assert = require('node:assert');
const Arit = require('../nucleo/aritmetica.js');

test('suma 4 + 3 en 4 bits da 0111 sin overflow', () => {
  const r = Arit.suma(4n, 3n, 4);
  assert.strictEqual(r.binario, '0111');
  assert.strictEqual(r.overflow, false);
  assert.strictEqual(r.resultado, 7n);
});

test('suma 5 + 4 en 4 bits desborda (rango -8..7)', () => {
  const r = Arit.suma(5n, 4n, 4);
  assert.strictEqual(r.overflow, true);
});

test('suma -5 + -4 en 4 bits desborda', () => {
  const r = Arit.suma(-5n, -4n, 4);
  assert.strictEqual(r.overflow, true);
});

test('resta 4 - 7 en 4 bits da -3 (1101)', () => {
  const r = Arit.resta(4n, 7n, 4);
  assert.strictEqual(r.resultado, -3n);
  assert.strictEqual(r.binario, '1101');
});

test('suma -7 + 5 en 4 bits da -2 sin overflow', () => {
  const r = Arit.suma(-7n, 5n, 4);
  assert.strictEqual(r.resultado, -2n);
  assert.strictEqual(r.overflow, false);
});
