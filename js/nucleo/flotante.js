(function (global) {
  'use strict';

  // Separa un patrón de bits en signo, exponente y mantisa según el tamaño.
  function descomponer(patron, bits) {
    if (bits === 32) {
      return { signo: patron[0], exp: patron.slice(1, 9), mantisa: patron.slice(9), sesgo: 127 };
    }
    return { signo: patron[0], exp: patron.slice(1, 12), mantisa: patron.slice(12), sesgo: 1023 };
  }

  // Decimal -> patrón IEEE 754. precision: 'simple' (32 bits) o 'doble' (64 bits).
  function aIEEE754(decimalStr, precision) {
    const bits = precision === 'doble' ? 64 : 32;
    const num = Number(decimalStr);
    if (Number.isNaN(num)) throw new Error('Número inválido: ' + decimalStr);
    const stored = bits === 32 ? Math.fround(num) : num;

    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    let patron;
    if (bits === 32) {
      dv.setFloat32(0, num);
      patron = dv.getUint32(0).toString(2).padStart(32, '0');
    } else {
      dv.setFloat64(0, num);
      const hi = dv.getUint32(0).toString(2).padStart(32, '0');
      const lo = dv.getUint32(4).toString(2).padStart(32, '0');
      patron = hi + lo;
    }

    const campos = descomponer(patron, bits);
    const eReal = parseInt(campos.exp, 2) - campos.sesgo;

    // Magnitud en binario (ilustrativo).
    const abs = Math.abs(stored);
    const enteroParte = Math.trunc(abs);
    let fracParte = abs - enteroParte;
    let fracBin = '';
    let guard = 0;
    const maxFrac = bits === 32 ? 26 : 55;
    while (fracParte > 0 && guard < maxFrac) {
      fracParte *= 2;
      const bit = Math.floor(fracParte);
      fracBin += bit;
      fracParte -= bit;
      guard++;
    }
    const binarioMagnitud = enteroParte.toString(2) + (fracBin ? '.' + fracBin : '');

    const pasos = [
      { descripcion: 'Signo', valor: campos.signo === '1' ? 'negativo (1)' : 'positivo (0)' },
      { descripcion: 'Magnitud en binario', valor: binarioMagnitud },
      { descripcion: 'Forma normalizada', valor: stored === 0 ? '0 (cero exacto)' : '1.' + campos.mantisa + ' × 2^' + eReal },
      { descripcion: 'Exponente real E = ' + eReal + ' → sesgado = E + ' + campos.sesgo, valor: campos.exp + ' (' + parseInt(campos.exp, 2) + ')' },
      { descripcion: 'Mantisa (tras el 1 implícito)', valor: campos.mantisa },
      { descripcion: 'Patrón IEEE 754 (' + bits + ' bits)', valor: patron }
    ];

    return {
      patron, signo: campos.signo, exp: campos.exp, mantisa: campos.mantisa,
      sesgo: campos.sesgo, bits, valor: stored, pasos
    };
  }

  // Operación en coma flotante. operacion: 'suma' | 'resta' | 'mult' | 'div'.
  function operar(aStr, bStr, operacion, precision) {
    const bits = precision === 'doble' ? 64 : 32;
    let a = Number(aStr), b = Number(bStr);
    if (Number.isNaN(a) || Number.isNaN(b)) throw new Error('Número inválido');
    if (bits === 32) { a = Math.fround(a); b = Math.fround(b); }

    let res, simbolo;
    switch (operacion) {
      case 'suma': res = a + b; simbolo = '+'; break;
      case 'resta': res = a - b; simbolo = '−'; break;
      case 'mult': res = a * b; simbolo = '×'; break;
      case 'div': res = a / b; simbolo = '÷'; break;
      default: throw new Error('Operación desconocida: ' + operacion);
    }
    if (bits === 32) res = Math.fround(res);

    const infoA = aIEEE754(String(a), precision);
    const infoB = aIEEE754(String(b), precision);
    const infoR = aIEEE754(String(res), precision);
    const expA = parseInt(infoA.exp, 2) - infoA.sesgo;
    const expB = parseInt(infoB.exp, 2) - infoB.sesgo;

    const pasos = [
      { descripcion: 'Operando A = ' + a, valor: infoA.signo + ' | ' + infoA.exp + ' | ' + infoA.mantisa },
      { descripcion: 'Operando B = ' + b, valor: infoB.signo + ' | ' + infoB.exp + ' | ' + infoB.mantisa }
    ];
    if (operacion === 'suma' || operacion === 'resta') {
      const d = Math.abs(expA - expB);
      pasos.push({ descripcion: 'Alinear exponentes (A=' + expA + ', B=' + expB + ')', valor: 'desplazar la mantisa menor ' + d + ' bit(s) a la derecha' });
      pasos.push({ descripcion: 'Operar significandos (' + simbolo + ') y normalizar', valor: '' });
    } else if (operacion === 'mult') {
      pasos.push({ descripcion: 'Sumar exponentes y restar el sesgo', valor: expA + ' + ' + expB + ' = ' + (expA + expB) });
      pasos.push({ descripcion: 'Multiplicar significandos (signo = XOR de signos)', valor: '' });
    } else {
      pasos.push({ descripcion: 'Restar exponentes y sumar el sesgo', valor: expA + ' − ' + expB + ' = ' + (expA - expB) });
      pasos.push({ descripcion: 'Dividir significandos (signo = XOR de signos)', valor: '' });
    }
    pasos.push({ descripcion: 'Resultado normalizado y redondeado', valor: infoR.signo + ' | ' + infoR.exp + ' | ' + infoR.mantisa });
    pasos.push({ descripcion: 'Patrón IEEE 754 del resultado', valor: infoR.patron });

    return { patron: infoR.patron, valor: res, simbolo, operandoA: infoA, operandoB: infoB, resultadoInfo: infoR, pasos };
  }

  const Flotante = { aIEEE754, operar };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Flotante = Flotante;
  if (typeof module !== 'undefined' && module.exports) module.exports = Flotante;
})(typeof self !== 'undefined' ? self : this);
