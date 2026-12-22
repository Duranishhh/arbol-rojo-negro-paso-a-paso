import { dibujarArbol } from '../../_comun/arbol.js';

const TONOS = ['rojo', 'negro', 'doble'];

export function dibujar(l, m, { nulos }) {
	dibujarArbol(l, m, {
		hijos: n => (n.hoja ? [] : [n.izq, n.der]),
		texto: n => (n.hoja ? '' : n.v),
		tono: n => TONOS[n.negro],
		nulos
	});
}
