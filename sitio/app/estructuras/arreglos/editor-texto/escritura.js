// Lo que comparten los dos editores: cómo se leen y se nombran las letras.
// Aquí «letra» es cualquier carácter: también un espacio o una coma.

import { texto } from '../../../nucleo/definir.js';

const PALABRAS = ['sol', 'mar', '_y', 'luna_', '_no', 'a', 'o', 's', ',', '_muy', 'hoy_', '_azul', 'ya', '¡', '_ayer'];
const FRASES = ['el_gato_duerme', 'llueve', 'buenos_días', 'pan_y_queso', 'sol', ''];
const PERMITIDO = { patron: /^[\p{L}\d _,.;:¡!¿?-]*$/u, ayuda: 'solo letras, números, espacios y signos de puntuación.' };

/** Lo que se teclea. Un espacio en la punta se perdería al leer el campo, así que también vale «_». */
export const campoTexto = texto('valor', 'Texto', { largo: 24, ...PERMITIDO, proponer: (m, azar) => azar.elegir(PALABRAS) });
export const campoDocumento = texto('documento', 'Texto del documento', { largo: 16, vacio: true, ...PERMITIDO, proponer: (m, azar) => azar.elegir(FRASES) });

/** Las letras de lo que se ha escrito en un campo. */
export const separar = escrito => [...escrito.normalize('NFC').replaceAll('_', ' ')];

/** Cómo se ve un espacio en el dibujo, para no confundirlo con una casilla vacía. */
export const ESPACIO = '·';

export const leer = letras => letras.map(letra => letra.v).join('');

/** Una letra o un trozo de texto, tal y como se nombran en una frase. */
export function decir(letras, id) {
	const escrito = leer(letras);
	// Un espacio pegado a las comillas no debe partir el renglón, y dos seguidos tienen que verse.
	const pegado = escrito.replace(/^ | $|(?<= ) /g, '\u00a0');
	return { texto: escrito === ' ' ? 'un espacio' : `«${pegado}»`, id };
}

export function describirTexto(letras, cursor) {
	return letras.length > 0 ? `El texto dice «${leer(letras)}», con el cursor en la posición ${cursor}.` : 'El texto está vacío.';
}

export const decirLetra = letra => decir([letra], letra.id);
