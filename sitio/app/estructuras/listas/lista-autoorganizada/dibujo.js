// La lista y, debajo, lo que ha costado cada búsqueda. En fila para pantallas
// anchas y en columna para las estrechas.

import { mostrar } from '../../../nucleo/textos.js';
import { medir } from '../../../vista/medidas.js';

const ANCHO = { simple: 78, conContador: 118 };

const FILA = {
	alto: 40,
	sitio: (i, fuera, ancho) => [i * (ancho + 36), fuera ? -84 : 0],
	seguido: 'izq', alSuelto: 'abajo', aLaFila: 'arriba',
	cabeza: 'izq', senales: 'abajo',
	separacion: 34, caben: 12, unidad: 12
};
const COLUMNA = {
	alto: 36,
	sitio: (i, fuera, ancho) => [fuera ? ancho + 46 : 0, i * 54],
	seguido: 'arriba', alSuelto: 'izq', aLaFila: 'der',
	cabeza: 'arriba', senales: 'izq',
	separacion: 26, caben: 7, unidad: 10
};

const vista = (eje, conContador) => (l, m) => dibujar(l, m, eje, conContador);
const vistas = conContador => ({
	fila: { titulo: 'En fila', dibujar: vista(FILA, conContador) },
	columna: { titulo: 'En columna', dibujar: vista(COLUMNA, conContador) }
});
export const vistasSimples = vistas(false);
export const vistasConContador = vistas(true);

function dibujar(l, m, eje, conContador) {
	dibujarLista(l, m, eje, conContador ? ANCHO.conContador : ANCHO.simple, conContador);
	l.grupo('costes', 'Comparaciones de cada búsqueda', g => dibujarCostes(g, m, eje), { donde: 'abajo', separacion: eje.separacion, alinear: 'inicio' });
}

// ---- La lista -------------------------------------------------------------------

function dibujarLista(l, m, eje, ancho, conContador) {
	const puestos = repartir(m, eje, ancho);
	for (const { n, x, y, puesto } of puestos.values()) {
		l.ficha(n.id, x, y, {
			campos: [
				{ nombre: 'dato', texto: n.v },
				...(conContador ? [{ nombre: 'dato', texto: `×${n.veces}`, w: 40 }] : []),
				{ nombre: 'sig', enlace: true, nulo: n.sig === null, w: 26 }
			],
			h: eje.alto, pie: eje === FILA && puesto > 0 ? puesto : undefined
		});
		if (eje === COLUMNA && puesto > 0) {
			l.rotulo(`puesto:${puesto}`, x - ancho / 2 - 14, y, puesto);
			// Los punteros van a la izquierda del número: a la derecha taparían el enlace del que está fuera.
			l.ancla(junto(n), x - ancho / 2 - 22, y);
		}
	}
	for (const { n, puesto } of puestos.values()) {
		if (n.sig) {
			const destino = puestos.get(n.sig.id);
			const puertoFin = puesto && destino.puesto ? eje.seguido : puesto ? eje.alSuelto : eje.aLaFila;
			l.arista(`${n.id}.sig`, n.id, n.sig.id, { puerto: 'sig', puertoFin });
		}
	}
	senalar(l, m, eje);
	// La lista ocupa siempre el mismo alto, con punteros o sin ellos: así los costes no bailan.
	l.reserva('sitio', 0, eje === FILA ? 60 : (m.tamano - 1) * 54, 10, 40);
	if (eje === COLUMNA) {
		l.reserva('margen', -ancho / 2 - 80, 0, 110, 10);
	}
}

/** En columna, la marca invisible que hay junto al número de cada nodo. */
const junto = n => `junto:${n.id}`;

/** Los nodos en su orden y, si hay uno fuera de la fila, junto al hueco que le toca. */
function repartir(m, eje, ancho) {
	const { nodos, suelto } = m;
	const puestos = new Map();
	const colocar = (n, i, puesto) => {
		const [x, y] = eje.sitio(i, !puesto, ancho);
		puestos.set(n.id, { n, x, y, puesto });
	};
	nodos.forEach((n, i) => colocar(n, i, i + 1));
	if (suelto) {
		const hueco = suelto.junto ? nodos.indexOf(suelto.junto) : nodos.length;
		colocar(suelto.nodo, nodos.length ? hueco - 0.5 : 0, 0);
	}
	return puestos;
}

function senalar(l, m, eje) {
	const suelto = m.suelto?.nodo;
	const destino = n => (n && eje === COLUMNA && n !== suelto ? junto(n) : n?.id);
	if (!m.cabeza) {
		l.nulo('vacia', 0, 0, { texto: 'nulo' });
	}
	l.puntero('cabeza', m.cabeza ? m.cabeza.id : 'vacia', { fijo: true, lado: eje.cabeza });
	if (m.usaPrevio) {
		l.puntero('previo', destino(m.previo), { texto: 'dos antes', lado: eje.senales });
	}
	l.puntero('anterior', destino(m.anterior), { lado: eje.senales });
	l.puntero('actual', destino(m.actual), { lado: m.actual && m.actual === suelto ? 'der' : eje.senales });
}

// ---- Lo que ha costado ------------------------------------------------------------

/** Una barra por búsqueda. El contorno es lo que habría costado sin mover a nadie. */
function dibujarCostes(l, m, { caben, unidad }) {
	const visibles = m.busquedas.slice(-caben);
	const paso = Math.max(38, ...visibles.map(b => medir(mostrar(b.v)) + 8));
	const largo = caben * paso;
	const tope = Math.max(4, m.tamano, ...visibles.map(b => Math.max(b.coste, b.quieta))) * unidad + 20;
	l.reserva('sitio', largo / 2, -tope / 2 + 12, largo, tope + 24);
	l.linea('suelo', 0, 0, largo, 0);
	visibles.forEach((b, i) => {
		const x = (i + 0.5) * paso;
		l.barra({ id: `${b.id}:quieta` }, x, 0, { w: 30, alto: b.quieta * unidad, tono: 'tenue', texto: '' });
		l.barra(b, x, 0, { w: 18, alto: b.coste * unidad, tono: 'a', texto: mostrar(b.v) });
		l.rotulo(`${b.id}:coste`, x, -Math.max(b.coste, b.quieta) * unidad - 13, b.coste);
	});
	if (visibles.length === 0) {
		l.rotulo('nada', largo / 2, -18, 'Aquí saldrá una barra por cada búsqueda.');
	}
	const total = (nombre, y, tono, texto) => {
		l.barra({ id: `clave:${nombre}` }, largo + 24, y + 6, { w: 12, alto: 12, tono, texto: '' });
		l.rotulo(`total:${nombre}`, largo + 38, y, texto, { ancla: 'inicio' });
	};
	total('regla', -36, 'a', `Total con esta regla: ${m.total}`);
	total('quieta', -12, 'tenue', `Total sin mover nada: ${m.totalQuieta}`);
}
