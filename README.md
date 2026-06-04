# Calculadora de Arquitectura de Computadores

App web que implementa los algoritmos de aritmética del computador del libro de
Stallings (Cap. 9), mostrando resultado y procedimiento paso a paso.

## Cómo usar
Abrir `index.html` con doble clic en cualquier navegador. No requiere instalación
ni internet.

## Cómo correr los tests (desarrollo)
Requiere Node.js. Desde la carpeta del proyecto:

```
node --test js/tests/*.test.js
```

## Estado por fases
- [x] Fase 1: Representación de enteros (decimal↔binario, signo-magnitud, C1, C2)
- [x] Fase 2: Aritmética de enteros (suma, resta, multiplicación sin signo, Booth, división sin/con signo)
- [x] Fase 3: Coma flotante (IEEE 754: conversión + suma, resta, multiplicación, división)
