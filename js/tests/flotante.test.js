const test = require('node:test');
const assert = require('node:assert');
const F = require('../nucleo/flotante.js');

test('aIEEE754 de 1.0 simple', () => {
  const r = F.aIEEE754('1', 'simple');
  assert.strictEqual(r.patron.length, 32);
  assert.strictEqual(r.signo, '0');
  assert.strictEqual(r.exp, '01111111');
  assert.strictEqual(r.mantisa, '0'.repeat(23));
});

test('aIEEE754 de -118.625 simple (1 10000101 1101101010...)', () => {
  const r = F.aIEEE754('-118.625', 'simple');
  assert.strictEqual(r.signo, '1');
  assert.strictEqual(r.exp, '10000101');
  assert.strictEqual(r.mantisa, '11011010100000000000000');
  assert.strictEqual(r.patron, '11000010111011010100000000000000');
});

test('aIEEE754 de 0 simple es todo ceros', () => {
  const r = F.aIEEE754('0', 'simple');
  assert.strictEqual(r.patron, '0'.repeat(32));
});

test('aIEEE754 de 1.0 doble', () => {
  const r = F.aIEEE754('1', 'doble');
  assert.strictEqual(r.patron.length, 64);
  assert.strictEqual(r.exp, '01111111111');
  assert.strictEqual(r.mantisa, '0'.repeat(52));
});

test('aIEEE754 rechaza un número inválido', () => {
  assert.throws(() => F.aIEEE754('abc', 'simple'));
});

test('operar suma 0.5 + 0.25 = 0.75 (simple)', () => {
  const r = F.operar('0.5', '0.25', 'suma', 'simple');
  assert.strictEqual(r.valor, 0.75);
  assert.strictEqual(r.resultadoInfo.exp, '01111110');
});

test('operar resta 1 - 0.25 = 0.75 (simple)', () => {
  assert.strictEqual(F.operar('1', '0.25', 'resta', 'simple').valor, 0.75);
});

test('operar mult 1.5 × 2 = 3 (simple)', () => {
  assert.strictEqual(F.operar('1.5', '2', 'mult', 'simple').valor, 3);
});

test('operar div 1 ÷ 2 = 0.5 (simple)', () => {
  assert.strictEqual(F.operar('1', '2', 'div', 'simple').valor, 0.5);
});

test('operar mult en doble 0.1 × 10 ≈ 1', () => {
  const r = F.operar('0.1', '10', 'mult', 'doble');
  assert.ok(Math.abs(r.valor - 1) < 1e-9);
});

test('operar devuelve pasos y patrón del resultado', () => {
  const r = F.operar('0.5', '0.25', 'suma', 'simple');
  assert.ok(Array.isArray(r.pasos));
  assert.strictEqual(r.patron.length, 32);
});
