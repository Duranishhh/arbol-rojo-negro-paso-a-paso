// Medidas comunes a todas las figuras, en unidades del lienzo.

export const CELDA = 48;
export const NODO = 44;
export const NIVEL = 74;
export const FICHA_ALTO = 44;
export const CAMPO_DATO = 52;
export const CAMPO_ENLACE = 28;
export const HUECO_LISTA = 42;

const ESTRECHAS = /[iljtfr.,;:'|!()[\]1 ]/;
const ANCHAS = /[mwMWQ@%∞]/;

/** Ancho aproximado de un texto. No depende del navegador, así que las figuras
 *  salen iguales en las pruebas y en la página. */
export function medir(texto, tamano = 16) {
	let ancho = 0;
	for (const letra of String(texto)) {
		ancho += ESTRECHAS.test(letra) ? 0.36 : ANCHAS.test(letra) ? 0.86 : /[A-ZÁÉÍÓÚÑ]/.test(letra) ? 0.68 : 0.58;
	}
	return ancho * tamano;
}

/** Ancho de un nodo: círculo hasta tres cifras, cápsula a partir de ahí. */
export function anchoNodo(texto, minimo = NODO) {
	return Math.max(minimo, Math.ceil(medir(texto) + 18));
}
