const test = require('node:test');
const assert = require('node:assert');
const Binario = require('../nucleo/binario.js');

test('bigIntABits rellena con ceros a la izquierda', () => {
  assert.strictEqual(Binario.bigIntABits(18n, 8), '00010010');
});

test('bigIntABits lanza error si no cabe', () => {
  assert.throws(() => Binario.bigIntABits(256n, 8));
});

test('rango sin signo de 8 bits es [0, 255]', () => {
  const r = Binario.rango('sin-signo', 8);
  assert.strictEqual(r.min, 0n);
  assert.strictEqual(r.max, 255n);
});

test('rango complemento-2 de 8 bits es [-128, 127]', () => {
  const r = Binario.rango('complemento-2', 8);
  assert.strictEqual(r.min, -128n);
  assert.strictEqual(r.max, 127n);
});

test('rango signo-magnitud de 8 bits es [-127, 127]', () => {
  const r = Binario.rango('signo-magnitud', 8);
  assert.strictEqual(r.min, -127n);
  assert.strictEqual(r.max, 127n);
});

test('rango complemento-1 de 5 bits es [-15, 15]', () => {
  const r = Binario.rango('complemento-1', 5);
  assert.strictEqual(r.min, -15n);
  assert.strictEqual(r.max, 15n);
});

test('validarRango lanza si el número se sale', () => {
  assert.throws(() => Binario.validarRango(200n, 'complemento-2', 8));
});
