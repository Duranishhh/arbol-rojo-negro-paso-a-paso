// Cómo se leen y se nombran las letras. Aquí «letra» es cualquier carácter:
// también un espacio o una coma.

import { texto } from '../../../nucleo/definir.js';

/** Un espacio no se ve; en el dibujo se marca con un punto a media altura. */
export const visible = letra => (letra.v === ' ' ? '·' : letra.v);

/** Las letras de un campo. Un espacio en la punta se perdería al leerlo, así que también vale «_». */
export const separar = escrito => [...escrito.normalize('NFC').replaceAll('_', ' ')];

export const leer = letras => letras.map(letra => letra.v).join('');

/** Una letra o un trozo de texto, tal y como se nombran en una frase. */
export function decir(letras, id) {
	const escrito = leer(letras);
	// Un espacio pegado a las comillas no debe partir el renglón.
	const pegado = escrito.replace(/^ | $/g, '\u00a0');
	return { texto: escrito === ' ' ? 'un espacio' : `«${pegado}»`, id };
}

const TROZOS = ['muy_', 'no_', 'otra_vez_', 'casi_', '_y', 'a', 'más', '_hoy', '¡', 'bien_', 'siempre_'];
const FRASES = ['Hola_me_llamo_Simón', 'el_gato_duerme_al_sol', 'pan_con_queso', 'nadie_lo_sabe_todavía', 'sol'];
const PERMITIDO = { patron: /^[\p{L}\d _,.;:¡!¿?-]+$/u, ayuda: 'solo letras, números, espacios y signos de puntuación.' };

export const campoTrozo = texto('valor', 'Texto', { largo: 10, ...PERMITIDO, proponer: (m, azar) => azar.elegir(TROZOS) });
export const campoFrase = maximo => texto('frase', 'Texto', { largo: maximo, ...PERMITIDO, proponer: (m, azar) => azar.elegir(FRASES) });
