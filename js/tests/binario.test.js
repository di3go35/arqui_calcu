const test = require('node:test');
const assert = require('node:assert');
const Binario = require('../nucleo/binario.js');

test('bigIntABits rellena con ceros a la izquierda', () => {
  assert.strictEqual(Binario.bigIntABits(18n, 8), '00010010');
});

test('bigIntABits lanza error si no cabe', () => {
  assert.throws(() => Binario.bigIntABits(256n, 8));
});
