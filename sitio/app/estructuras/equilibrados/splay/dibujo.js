import { dibujarArbol } from '../../_comun/arbol.js';
import { NODO } from '../../../vista/medidas.js';

/** Lo que ocupa a un lado del nodo un puntero con su nombre. */
const LETRERO = 110;

export function dibujar(l, m, { niveles }) {
	const nivel = niveles ? new Map([...anotarNiveles(m.raiz), ...anotarNiveles(m.suelto)]) : new Map();
	const opciones = { separacion: 26, insignia: n => nivel.get(n) };
	if (m.suelto) {
		l.bosque([m.raiz, m.suelto], { ...opciones, separacionArboles: 70 });
		l.puntero('iban antes', m.raiz.id, { fijo: true });
		l.puntero('iban después', m.suelto.id, { fijo: true });
	}
	else {
		dibujarArbol(l, m, opciones);
	}
	if (m.papeles) {
		nombrar(l, m, 'padre');
		nombrar(l, m, 'abuelo');
	}
}

/** Pone el nombre a un lado del nodo donde no tape a nadie. Si no cabe, basta con la frase del paso. */
function nombrar(l, m, papel) {
	const n = m.papeles[papel];
	if (!n) {
		return;
	}
	const { x, y } = l.piezas.get(l.claveDe(n.id));
	const otros = m.nodos().filter(otro => otro !== n).map(otro => l.piezas.get(l.claveDe(otro.id))).filter(p => p.y === y);
	const libre = signo => otros.every(p => (p.x - x) * signo < 0 || Math.abs(p.x - x) > LETRERO + NODO / 2);
	const lado = libre(1) ? 'der' : libre(-1) && 'izq';
	if (lado) {
		l.puntero(papel, n.id, { lado });
	}
}

/** Parejas de nodo y nivel; la raíz está en el 1. */
function anotarNiveles(n, nivel = 1) {
	return n ? [[n, nivel], ...anotarNiveles(n.izq, nivel + 1), ...anotarNiveles(n.der, nivel + 1)] : [];
}
