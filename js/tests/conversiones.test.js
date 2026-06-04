const test = require('node:test');
const assert = require('node:assert');
const Conv = require('../nucleo/conversiones.js');

test('aRepresentacion C2 de -18 en 8 bits devuelve binario y pasos', () => {
  const r = Conv.aRepresentacion(-18n, 8, 'complemento-2');
  assert.strictEqual(r.binario, '11101110');
  assert.ok(Array.isArray(r.pasos));
  assert.ok(r.pasos.length >= 3); // magnitud, invertir, sumar 1
});

test('aRepresentacion sin-signo de 18 en 8 bits', () => {
  const r = Conv.aRepresentacion(18n, 8, 'sin-signo');
  assert.strictEqual(r.binario, '00010010');
});

test('binarioADecimal interpreta C2 negativo', () => {
  const r = Conv.binarioADecimal('11101110', 'complemento-2');
  assert.strictEqual(r.resultado, -18n);
});

test('binarioADecimal interpreta sin signo', () => {
  const r = Conv.binarioADecimal('00010010', 'sin-signo');
  assert.strictEqual(r.resultado, 18n);
});

test('aRepresentacion lanza si el número se sale del rango', () => {
  assert.throws(() => Conv.aRepresentacion(200n, 8, 'complemento-2'));
});
