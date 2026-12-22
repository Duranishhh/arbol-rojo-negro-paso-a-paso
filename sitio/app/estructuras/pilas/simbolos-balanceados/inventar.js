// Textos al azar para el botón de proponer y las pruebas: la mitad están bien y la
// otra mitad tienen un solo fallo, de cualquiera de los tres tipos.

import { PAREJAS } from './simbolos.js';

const LETRAS = ['a', 'b', 'x', 'y', '1', '2', '5', '+', '×', '−'];

/** Un texto bien escrito con ese número de parejas, unas dentro de otras o seguidas. */
function inventarBien(azar, parejas) {
	if (parejas === 0) {
		return azar.real() < 0.25 ? azar.elegir(LETRAS) : '';
	}
	const dentro = azar.entero(parejas);
	const [abre, cierra] = azar.elegir(PAREJAS);
	return abre + inventarBien(azar, dentro) + cierra + inventarBien(azar, parejas - 1 - dentro);
}

/** Quita, cambia o añade un símbolo en un lugar al azar. */
function estropear(azar, texto) {
	const lugar = azar.entero(texto.length);
	const otro = azar.elegir(PAREJAS.flat());
	const resto = texto.slice(lugar + 1);
	return texto.slice(0, lugar) + azar.elegir([resto, otro + resto, texto[lugar] + otro + resto]);
}

export function inventarTexto(azar) {
	const bien = inventarBien(azar, azar.entre(2, 5));
	return azar.real() < 0.5 ? bien : estropear(azar, bien);
}
