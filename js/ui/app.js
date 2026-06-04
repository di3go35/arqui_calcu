(function (global) {
  'use strict';

  const Conv = global.Nucleo.Conversiones;
  const Binario = global.Nucleo.Binario;
  const R = global.UI.Render;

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
