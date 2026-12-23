import { dibujarPalabras } from '../trie/dibujo.js';

export function dibujar(l, m) {
	dibujarPalabras(l, m, { raiz: m.desplegado ? desplegar(m.raiz) : m.raiz, juntas: true });
}

/** El mismo árbol con una letra por rama. Los nodos que añade llevan trazo discontinuo. */
function desplegar(nodo) {
	return { ...nodo, hijos: nodo.hijos.map(hijo => {
		const ultimo = { ...desplegar(hijo), letras: hijo.letras.slice(-1) };
		return hijo.letras.slice(0, -1).reduceRight((siguiente, letra) => ({ id: `${letra.id}.paso`, letras: [letra], fin: false, hijos: [siguiente], tono: 'tenue' }), ultimo);
	}) };
}
