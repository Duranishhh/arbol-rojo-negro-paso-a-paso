// La misma lista, en fila o en columna. En los dos casos hay tres carriles: el
// del centro es la lista (o la mezcla que va creciendo) y los de los lados, los
// nodos que esperan o las dos listas que se están juntando.

import { mostrar } from '../../../nucleo/textos.js';
import { medir } from '../../../vista/medidas.js';
import { potencia, escribirPolinomio } from './modelo.js';

const HUECO = 42;

// Qué campos lleva cada nodo, además del enlace, y cuánto mide de ancho.
const VALOR = {
	ancho: 80, titulos: ['Lista A', 'Mezcla', 'Lista B'],
	campos: n => [{ nombre: 'dato', texto: n.v }]
};
const TERMINO = {
	ancho: 112, titulos: ['P', 'P + Q', 'Q'],
	campos: n => [
		{ nombre: 'dato', texto: n.coeficiente, w: Math.max(44, medir(mostrar(n.coeficiente)) + 16) },
		{ nombre: 'dato', texto: potencia(n.exponente), w: 40 }
	]
};

const FILA = {
	sitio: (i, carril, ancho) => [i * (ancho + HUECO), carril * 114],
	seguido: 'izq', deAntes: 'arriba', deDespues: 'abajo',
	cabeza: 'izq', actual: 'abajo', toca: ['arriba', 'abajo'],
	titulo: (carril, ancho) => [-ancho / 2 - 108, carril * 114, 'fin']
};
const COLUMNA = {
	sitio: (i, carril, ancho) => [carril * (ancho + 50), i * 78],
	seguido: 'arriba', deAntes: 'izq', deDespues: 'der',
	cabeza: 'arriba', actual: 'der', toca: ['arriba', 'arriba'],
	titulo: (carril, ancho) => [carril * (ancho + 50), -84, 'medio']
};

const vista = (tipo, eje) => (l, m) => dibujar(l, m, tipo, eje);
export const valoresEnFila = vista(VALOR, FILA);
export const valoresEnColumna = vista(VALOR, COLUMNA);
export const polinomioEnFila = vista(TERMINO, FILA);
export const polinomioEnColumna = vista(TERMINO, COLUMNA);

function dibujar(l, m, tipo, eje) {
	const puestos = m.mezcla ? repartirMezcla(m.mezcla) : repartirLista(m);
	// En fila, la lista queda centrada; así no salta al acabar la mezcla.
	const total = Math.max(1, m.mezcla ? m.mezcla.caben : m.nodos.length);
	const donde = (i, carril) => eje.sitio(i - (total - 1) / 2, carril, tipo.ancho);

	for (const { n, i, carril } of puestos.values()) {
		l.ficha(n.id, ...donde(i, carril), { campos: [...tipo.campos(n), { nombre: 'sig', enlace: true, nulo: n.sig === null }] });
	}
	for (const { n, carril } of puestos.values()) {
		const destino = n.sig && puestos.get(n.sig.id);
		if (destino) {
			const puertoFin = destino.carril === carril ? eje.seguido : carril < destino.carril ? eje.deAntes : eje.deDespues;
			l.arista(`${n.id}.sig`, n.id, n.sig.id, { puerto: 'sig', puertoFin });
		}
	}
	const primero = m.mezcla ? m.mezcla.hechos[0] : m.cabeza;
	if (!primero) {
		l.nulo('vacia', ...donde(0, 0), { texto: 'nulo' });
	}
	l.puntero('cabeza', primero ? primero.id : 'vacia', { fijo: true, lado: eje.cabeza });
	l.puntero('anterior', m.anterior?.id, { lado: eje.actual });
	l.puntero('actual', m.actual?.id, { lado: eje.actual });

	if (m.mezcla) {
		l.puntero('enA', m.mezcla.enA?.id, { lado: eje.toca[0], texto: 'toca' });
		l.puntero('enB', m.mezcla.enB?.id, { lado: eje.toca[1], texto: 'toca' });
		const [x0, y0] = donde(0, 0);
		tipo.titulos.forEach((titulo, k) => {
			const [x, y, ancla] = eje.titulo(k - 1, tipo.ancho);
			l.rotulo(`titulo${k}`, x0 + x, y0 + y, titulo, { clase: 'titulo', ancla });
		});
	}
	else if (tipo === TERMINO) {
		const abajo = eje === FILA ? 106 : donde(total - 1, 0)[1] + 60;
		l.rotulo('escrito', 0, abajo, m.cabeza ? escribirPolinomio(m.nodos) : 'Vale 0', { clase: 'fuerte' });
	}
}

/** La lista en el carril central. El nodo suelto espera al lado de su hueco. */
function repartirLista(m) {
	const { nodos, suelto } = m;
	const puestos = new Map(nodos.map((n, i) => [n.id, { n, i, carril: 0 }]));
	if (suelto) {
		const hueco = suelto.junto ? nodos.indexOf(suelto.junto) : nodos.length;
		puestos.set(suelto.nodo.id, { n: suelto.nodo, i: nodos.length ? hueco - 0.5 : 0, carril: -1 });
	}
	return puestos;
}

/** Los nodos que ya han pasado dejan libre su sitio en la entrada: se ve cuántos faltan. */
function repartirMezcla({ a, b, hechos, liberados }) {
	const puestos = new Map();
	const colocar = (lista, carril) => lista.forEach((n, i) => puestos.set(n.id, { n, i, carril }));
	colocar(a, -1);
	colocar(b, 1);
	colocar(hechos, 0);
	liberados.forEach(n => puestos.delete(n.id));
	return puestos;
}
