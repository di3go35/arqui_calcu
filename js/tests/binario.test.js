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

test('complementoBooleano invierte cada bit', () => {
  assert.strictEqual(Binario.complementoBooleano('00010010'), '11101101');
});

test('sumarUno suma 1 sin acarreo', () => {
  assert.strictEqual(Binario.sumarUno('11101101'), '11101110');
});

test('sumarUno propaga el acarreo', () => {
  assert.strictEqual(Binario.sumarUno('00000111'), '00001000');
});

test('sumarUno con desbordamiento da todo ceros', () => {
  assert.strictEqual(Binario.sumarUno('11111111'), '00000000');
});

test('sinSigno de 18 en 8 bits', () => {
  assert.strictEqual(Binario.sinSigno(18n, 8), '00010010');
});

test('signoMagnitud de +18 en 8 bits', () => {
  assert.strictEqual(Binario.signoMagnitud(18n, 8), '00010010');
});

test('signoMagnitud de -18 en 8 bits', () => {
  assert.strictEqual(Binario.signoMagnitud(-18n, 8), '10010010');
});

test('complementoA1 de -18 en 8 bits', () => {
  // +18 = 00010010 -> invertir = 11101101
  assert.strictEqual(Binario.complementoA1(-18n, 8), '11101101');
});

test('complementoA2 de +18 en 8 bits (Stallings)', () => {
  assert.strictEqual(Binario.complementoA2(18n, 8), '00010010');
});

test('complementoA2 de -18 en 8 bits (Stallings)', () => {
  // 00010010 -> invertir 11101101 -> +1 = 11101110
  assert.strictEqual(Binario.complementoA2(-18n, 8), '11101110');
});

test('complementoA2 de -128 en 8 bits (caso límite)', () => {
  assert.strictEqual(Binario.complementoA2(-128n, 8), '10000000');
});
