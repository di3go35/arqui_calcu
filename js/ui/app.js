(function (global) {
  'use strict';

  const Conv = global.Nucleo.Conversiones;
  const Binario = global.Nucleo.Binario;
  const R = global.UI.Render;
  const Arit = global.Nucleo.Aritmetica;
  const Div = global.Nucleo.Division;
  const Flot = global.Nucleo.Flotante;

  // Definición del menú. Cada operación tiene un id y una función que pinta su panel.
  const MENU = [
    {
      titulo: 'Representación de enteros',
      operaciones: [
        { id: 'decimal-binario', nombre: 'Decimal ↔ binario', pintar: pintarDecimalBinario },
        { id: 'signo-magnitud', nombre: 'Signo-magnitud', pintar: () => pintarARepresentacion('signo-magnitud', 'Signo-magnitud') },
        { id: 'complemento-1', nombre: 'Complemento a 1', pintar: () => pintarARepresentacion('complemento-1', 'Complemento a 1') },
        { id: 'complemento-2', nombre: 'Complemento a 2', pintar: () => pintarARepresentacion('complemento-2', 'Complemento a 2') }
      ]
    },
    {
      titulo: 'Aritmética de enteros',
      operaciones: [
        { id: 'suma', nombre: 'Suma (C2)', pintar: () => pintarSumaResta('suma', 'Suma en complemento a 2') },
        { id: 'resta', nombre: 'Resta (C2)', pintar: () => pintarSumaResta('resta', 'Resta en complemento a 2') },
        { id: 'mult-sin', nombre: 'Multiplicación sin signo', pintar: pintarMultSinSigno },
        { id: 'booth', nombre: 'Multiplicación con signo (Booth)', pintar: pintarBooth },
        { id: 'div-sin', nombre: 'División sin signo', pintar: pintarDivSinSigno },
        { id: 'div-con', nombre: 'División con signo (C2)', pintar: pintarDivConSigno }
      ]
    },
    {
      titulo: 'Coma flotante',
      operaciones: [
        { id: 'ieee', nombre: 'Conversión IEEE 754', pintar: pintarConversionFloat },
        { id: 'fsuma', nombre: 'Suma', pintar: () => pintarOperacionFloat('suma', 'Suma en coma flotante') },
        { id: 'fresta', nombre: 'Resta', pintar: () => pintarOperacionFloat('resta', 'Resta en coma flotante') },
        { id: 'fmult', nombre: 'Multiplicación', pintar: () => pintarOperacionFloat('mult', 'Multiplicación en coma flotante') },
        { id: 'fdiv', nombre: 'División', pintar: () => pintarOperacionFloat('div', 'División en coma flotante') }
      ]
    }
  ];

  const panel = () => document.getElementById('panel');

  // Limpia el contenedor central y lo repuebla (render centralizado).
  function limpiarPanel() {
    const p = panel();
    while (p.firstChild) p.removeChild(p.firstChild);
    return p;
  }

  // ---- Pantalla: decimal -> representación (SM, C1, C2) ----
  function pintarARepresentacion(representacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));

    const campoNum = R.el('div', 'campo');
    campoNum.appendChild(R.el('label', null, 'Número decimal'));
    const inputNum = R.el('input'); inputNum.type = 'text'; inputNum.value = '-18';
    campoNum.appendChild(inputNum);
    card.appendChild(campoNum);

    const campoBits = R.el('div', 'campo');
    campoBits.appendChild(R.el('label', null, 'Número de bits (n)'));
    const inputBits = R.el('input'); inputBits.type = 'number'; inputBits.min = '2'; inputBits.value = '8';
    campoBits.appendChild(inputBits);
    card.appendChild(campoBits);

    const infoRango = R.el('div', 'rango-info');
    card.appendChild(infoRango);

    function actualizarRango() {
      try {
        const n = parseInt(inputBits.value, 10);
        const r = Binario.rango(representacion, n);
        infoRango.textContent = 'Rango válido: [' + r.min + ', ' + r.max + ']';
      } catch (e) { infoRango.textContent = ''; }
    }
    inputBits.addEventListener('input', actualizarRango);
    actualizarRango();

    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);

    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const valor = BigInt(inputNum.value.trim());
        const n = parseInt(inputBits.value, 10);
        const r = Conv.aRepresentacion(valor, n, representacion);
        salida.appendChild(R.bloqueResultado(r.binario, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });

    p.appendChild(card);
  }

  // ---- Pantalla: decimal <-> binario (sin signo) y binario -> decimal ----
  function pintarDecimalBinario() {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, 'Decimal ↔ binario'));

    const campoNum = R.el('div', 'campo');
    campoNum.appendChild(R.el('label', null, 'Número decimal (≥ 0)'));
    const inputNum = R.el('input'); inputNum.type = 'text'; inputNum.value = '18';
    campoNum.appendChild(inputNum);
    card.appendChild(campoNum);

    const campoBits = R.el('div', 'campo');
    campoBits.appendChild(R.el('label', null, 'Número de bits (n)'));
    const inputBits = R.el('input'); inputBits.type = 'number'; inputBits.min = '1'; inputBits.value = '8';
    campoBits.appendChild(inputBits);
    card.appendChild(campoBits);

    const btn = R.el('button', 'btn', 'Convertir a binario');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);

    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const valor = BigInt(inputNum.value.trim());
        const n = parseInt(inputBits.value, 10);
        const r = Conv.aRepresentacion(valor, n, 'sin-signo');
        salida.appendChild(R.bloqueResultado(r.binario, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });

    p.appendChild(card);
  }

  // Helper: crea un campo de texto con etiqueta y valor inicial.
  function campoTexto(card, etiqueta, valorInicial, tipo) {
    const campo = R.el('div', 'campo');
    campo.appendChild(R.el('label', null, etiqueta));
    const input = R.el('input');
    input.type = tipo || 'text';
    input.value = valorInicial;
    campo.appendChild(input);
    card.appendChild(campo);
    return input;
  }

  // ---- Suma / Resta en C2 ----
  function pintarSumaResta(operacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, operacion === 'resta' ? 'Minuendo A' : 'Operando A', '4');
    const inB = campoTexto(card, operacion === 'resta' ? 'Sustraendo B' : 'Operando B', '7');
    const inBits = campoTexto(card, 'Número de bits (n)', '4', 'number');
    const infoRango = R.el('div', 'rango-info');
    card.appendChild(infoRango);
    function actualizarRango() {
      try {
        const n = parseInt(inBits.value, 10);
        const r = Binario.rango('complemento-2', n);
        infoRango.textContent = 'Rango válido (C2): [' + r.min + ', ' + r.max + ']';
      } catch (e) { infoRango.textContent = ''; }
    }
    inBits.addEventListener('input', actualizarRango);
    actualizarRango();
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const a = BigInt(inA.value.trim());
        const b = BigInt(inB.value.trim());
        const n = parseInt(inBits.value, 10);
        const r = (operacion === 'suma') ? Arit.suma(a, b, n) : Arit.resta(a, b, n);
        const texto = r.binario + ' = ' + r.resultado + (r.overflow ? '  ⚠ DESBORDAMIENTO' : '');
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  // Helper para pantallas de multiplicación/división con tabla de registros.
  function pintarConRegistros(titulo, etiquetaA, valA, etiquetaB, valB, valBits, calcular, columnas) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, etiquetaA, valA);
    const inB = campoTexto(card, etiquetaB, valB);
    const inBits = campoTexto(card, 'Número de bits (n)', valBits, 'number');
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const a = BigInt(inA.value.trim());
        const b = BigInt(inB.value.trim());
        const n = parseInt(inBits.value, 10);
        const r = calcular(a, b, n);
        let contenido = R.procedimiento(columnas, r.pasos);
        if (r.pasosExtra) {
          const wrap = R.el('div');
          wrap.appendChild(contenido);
          wrap.appendChild(R.el('div', 'rango-info', r.tituloExtra || ''));
          wrap.appendChild(R.procedimiento(r.columnasExtra, r.pasosExtra));
          contenido = wrap;
        }
        salida.appendChild(R.bloqueResultadoTabla(r.texto, contenido));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  function pintarMultSinSigno() {
    pintarConRegistros(
      'Multiplicación sin signo', 'Multiplicando', '11', 'Multiplicador', '13', '4',
      (a, b, n) => {
        const r = Arit.multiplicacionSinSigno(a, b, n);
        r.texto = r.binario + ' = ' + r.resultado;
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'C', titulo: 'C' },
        { clave: 'A', titulo: 'A' }, { clave: 'Q', titulo: 'Q' },
        { clave: 'M', titulo: 'M' }, { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarBooth() {
    pintarConRegistros(
      'Multiplicación con signo — Booth', 'Multiplicando', '-3', 'Multiplicador', '4', '5',
      (a, b, n) => {
        const r = Arit.booth(a, b, n);
        r.texto = r.binario + ' = ' + r.resultado;
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
        { clave: 'Q', titulo: 'Q' }, { clave: 'Qm1', titulo: 'Q-1' },
        { clave: 'M', titulo: 'M' }, { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarDivSinSigno() {
    pintarConRegistros(
      'División sin signo', 'Dividendo', '147', 'Divisor', '11', '8',
      (a, b, n) => {
        const r = Div.divisionSinSigno(a, b, n);
        r.texto = 'Cociente: ' + r.cociente + ' (' + r.resultado + ')  ·  Resto: ' + r.resto + ' (' + r.restoValor + ')';
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
        { clave: 'Q', titulo: 'Q' }, { clave: 'M', titulo: 'M' },
        { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarDivConSigno() {
    pintarConRegistros(
      'División con signo (C2)', 'Dividendo', '-7', 'Divisor', '3', '5',
      (a, b, n) => {
        const r = Div.divisionConSigno(a, b, n);
        r.texto = 'Cociente: ' + r.cocienteValor + '  ·  Resto: ' + r.restoValor;
        r.pasosExtra = r.pasosMagnitud;
        r.tituloExtra = 'División de magnitudes (registros A, Q, M):';
        r.columnasExtra = [
          { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
          { clave: 'Q', titulo: 'Q' }, { clave: 'M', titulo: 'M' },
          { clave: 'op', titulo: 'Operación' }
        ];
        return r;
      },
      [{ clave: 'descripcion', titulo: 'Paso' }, { clave: 'valor', titulo: 'Valor' }]
    );
  }

  // Helper: añade un selector de precisión (simple/doble) a una card. Devuelve el <select>.
  function selectorPrecision(card) {
    const campo = R.el('div', 'campo');
    campo.appendChild(R.el('label', null, 'Precisión'));
    const sel = R.el('select');
    const o1 = R.el('option', null, 'Simple (32 bits)'); o1.value = 'simple';
    const o2 = R.el('option', null, 'Doble (64 bits)'); o2.value = 'doble';
    sel.appendChild(o1); sel.appendChild(o2);
    campo.appendChild(sel);
    card.appendChild(campo);
    return sel;
  }

  // ---- Conversión IEEE 754 ----
  function pintarConversionFloat() {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, 'Conversión IEEE 754'));
    const inNum = campoTexto(card, 'Número decimal (ej. -118.625)', '-118.625');
    const sel = selectorPrecision(card);
    const btn = R.el('button', 'btn', 'Convertir');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const r = Flot.aIEEE754(inNum.value.trim(), sel.value);
        const texto = r.signo + ' | ' + r.exp + ' | ' + r.mantisa + '   =   ' + r.valor;
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  // ---- Operaciones en coma flotante ----
  function pintarOperacionFloat(operacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, 'Operando A', '0.5');
    const inB = campoTexto(card, 'Operando B', '0.25');
    const sel = selectorPrecision(card);
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const r = Flot.operar(inA.value.trim(), inB.value.trim(), operacion, sel.value);
        const texto = 'Resultado: ' + r.valor + '   ·   patrón: ' + r.patron;
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  // ---- Construcción del menú lateral ----
  function construirMenu() {
    const menu = document.getElementById('menu');
    MENU.forEach((seccion, i) => {
      const cont = R.el('div', 'menu-seccion' + (i === 0 ? ' abierta' : ''));
      const titulo = R.el('div', 'menu-titulo');
      titulo.appendChild(R.el('span', null, seccion.titulo));
      titulo.appendChild(R.el('span', null, '▾'));
      titulo.addEventListener('click', () => cont.classList.toggle('abierta'));
      cont.appendChild(titulo);
      const sub = R.el('div', 'menu-sub');
      seccion.operaciones.forEach(op => {
        const b = R.el('button', null, op.nombre);
        b.addEventListener('click', () => {
          document.querySelectorAll('.menu-sub button').forEach(x => x.classList.remove('activa'));
          b.classList.add('activa');
          op.pintar();
        });
        sub.appendChild(b);
      });
      cont.appendChild(sub);
      menu.appendChild(cont);
    });
  }

  // ---- Tema claro/oscuro ----
  function initTema() {
    const btn = document.getElementById('toggle-tema');
    btn.addEventListener('click', () => {
      const actual = document.documentElement.getAttribute('data-tema');
      document.documentElement.setAttribute('data-tema', actual === 'oscuro' ? 'claro' : 'oscuro');
    });
  }

  // ---- Arranque ----
  document.addEventListener('DOMContentLoaded', () => {
    construirMenu();
    initTema();
    pintarDecimalBinario(); // pantalla inicial
  });
})(typeof self !== 'undefined' ? self : this);
