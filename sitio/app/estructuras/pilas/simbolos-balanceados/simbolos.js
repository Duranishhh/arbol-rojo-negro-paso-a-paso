// Qué abre, qué cierra y quién va con quién.

export const PAREJAS = [['(', ')'], ['[', ']'], ['{', '}']];

const CIERRE_DE = Object.fromEntries(PAREJAS);
const TIPO = Object.fromEntries(PAREJAS.flatMap(([abre, cierra], i) => [[abre, i], [cierra, i]]));

export const abre = simbolo => simbolo.v in CIERRE_DE;
export const cierra = simbolo => simbolo.v in TIPO && !abre(simbolo);
export const encajan = (apertura, cierre) => CIERRE_DE[apertura.v] === cierre.v;

/** 0, 1 o 2 según la pareja a la que pertenece; nada si no abre ni cierra. */
export const tipoDe = simbolo => TIPO[simbolo.v];

/** Los símbolos de un texto, uno a uno. Los espacios no aportan nada y se quitan. */
export const separar = texto => [...texto.normalize('NFC')].filter(letra => !/\s/.test(letra));
