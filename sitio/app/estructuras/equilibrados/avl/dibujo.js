import { dibujarArbol } from '../../_comun/arbol.js';
import { conSigno } from './modelo.js';

export function dibujar(l, m, { alturas }) {
	dibujarArbol(l, m, {
		separacion: 26,
		insignia: n => conSigno(n.factor),
		pie: n => alturas && (n.factor === null ? '?' : n.alto)
	});
}
