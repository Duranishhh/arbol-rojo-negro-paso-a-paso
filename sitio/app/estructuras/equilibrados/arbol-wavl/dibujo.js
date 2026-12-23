import { dibujarArbol } from '../../_comun/arbol.js';
import { diferencia } from './modelo.js';

const CAMPOS = ['izq', 'der'];

/** A mitad de un giro puede haber una diferencia negativa. */
const conMenos = numero => String(numero).replace('-', '−');

/** A la izquierda del nodo: debajo se confundiría con las diferencias de sus enlaces. */
function rotularNiveles(l, n, cuantos) {
	const { x, y, w } = l.piezas.get(n.id);
	l.rotulo(`${n.id}.niveles`, x - w / 2 - 13, y, `${cuantos} niv.`, { ancla: 'fin' });
}

export function dibujar(l, m, { huecos, niveles }) {
	const seVe = n => huecos || m.conHuecos.includes(n.id);
	const hueco = (n, campo) => (seVe(n) ? { hoja: true, hueco: true, id: `${n.id}.${campo}.nulo` } : null);
	dibujarArbol(l, m, {
		hijos: n => CAMPOS.map(campo => n[campo] || hueco(n, campo)),
		// Enlaces largos: tienen que verse a los dos lados del número que llevan.
		nivel: 88,
		separacion: niveles ? 64 : 40,
		insignia: n => n.rango,
		peso: (padre, hijo, indice) => conMenos(diferencia(padre, CAMPOS[indice]))
	});
	if (niveles) {
		m.nodos().forEach(n => rotularNiveles(l, n, m.altura(n)));
	}
}
