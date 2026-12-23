import { mostrar } from '../../../nucleo/textos.js';

// Cómo se escriben los números dentro de una cuenta.

export const conSigno = v => (v > 0 ? `+${v}` : mostrar(v));

/** Un dato que va detrás de un signo: si es negativo, entre paréntesis. */
export const trasSigno = ({ id, v }) => ({ texto: v < 0 ? `(${mostrar(v)})` : mostrar(v), id });
