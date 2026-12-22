import { SALIDAS_VISIBLES } from './modelo.js';

// La pila va en vertical, con la base abajo: se entra y se sale por arriba. A la
// derecha, los que han ido saliendo.

const CASILLA = { w: 64, h: 44 };
/** La dinámica guarda sitio para estos nodos aunque tenga menos: así no cambia de tamaño a cada paso. */
const PISOS_MINIMOS = 4;

/** El dato y el enlace de un nodo. Fijos, para que las flechas bajen rectas. */
const NODO = { dato: 60, enlace: 28, h: 38 };
const SALTO = 62;
/** Lo que se aparta de la columna, a la derecha y hacia arriba, el nodo que está fuera de la pila. */
const APARTE = { x: 66, y: -16 };
/** Del centro del nodo al punto del que sale su enlace. */
const PUNTO = NODO.dato / 2;

export function dibujarEstatica(l, m) {
	const n = m.casillas.length;
	const { pos } = l.fila('a', m.casillas, {
		...CASILLA, vertical: true, tono: (i, dato) => (dato && i <= m.cima ? 'normal' : 'vacio'), tonoValor: (i, dato) => (dato.resto ? 'tenue' : 'normal')
	});
	if (m.cima === -1) {
		dibujarFuera(l);
	}
	l.puntero('cima', `a[${m.cima}]`, { fijo: true, lado: 'izq' });
	l.rotulo('base', CASILLA.w / 2 + 12, 0, 'base', { ancla: 'inicio' });

	const [, ultima] = pos(n - 1);
	const arriba = ultima - CASILLA.h / 2 - 36;
	if (m.llega) {
		l.valor(m.llega, 0, arriba);
		l.rotulo('llega', 34, arriba, 'llega', { ancla: 'inicio' });
	}
	dibujarSalidas(l, m, 176, ultima / 2);
	reservar(l, -130, arriba - 24, CASILLA.h + 24);
}

/** Debajo de la base no hay casilla, pero el puntero necesita algo que señalar. */
function dibujarFuera(l) {
	const y = CASILLA.h - 4;
	// Tan ancha como una casilla con su índice, para que el puntero solo suba y baje.
	l.ancla('a[-1]', 0, y, CASILLA.w + 40, 0);
	l.rotulo('fuera.indice', -CASILLA.w / 2 - 14, y, -1, { clase: 'mono' });
	l.rotulo('fuera', -CASILLA.w / 2 + 2, y, 'fuera del arreglo', { ancla: 'inicio' });
}

export function dibujarDinamica(l, m) {
	const nodos = m.enOrden;
	const altura = i => -i * SALTO;
	nodos.forEach((n, i) => dibujarNodo(l, n, 0, altura(i)));
	if (m.aparte) {
		dibujarNodo(l, m.aparte, APARTE.x, altura(nodos.length) + APARTE.y);
	}
	for (const n of [...nodos, m.aparte]) {
		if (n?.sig) {
			// Si el destino lleva anillo, la punta se queda por fuera.
			const dy = l.estados.has(n.sig.id) ? -5 : 0;
			l.arista(`${n.id}.sig`, n.id, n.sig.id, { puerto: { dx: PUNTO, dy: NODO.h / 2 }, puertoFin: { lado: 'arriba', dx: PUNTO, dy } });
		}
	}

	if (m.cima) {
		l.rotulo('base', PUNTO + 26, 0, 'base', { ancla: 'inicio' });
	}
	else {
		// Un sitio del tamaño de un nodo, para que el puntero solo suba y baje.
		l.ancla('vacia', 0, 0, NODO.dato + NODO.enlace, NODO.h);
		l.nulo('nulo', -NODO.dato / 2 - 6, 0, { texto: 'nulo' });
	}
	l.puntero('cima', m.cima ? m.cima.id : 'vacia', { fijo: true, lado: 'izq' });

	dibujarSalidas(l, m, 214, altura(PISOS_MINIMOS - 1) / 2);
	const pisos = Math.max(PISOS_MINIMOS, nodos.length + (m.aparte ? 1 : 0));
	reservar(l, -130, altura(pisos - 1) + APARTE.y - 26, 34);
}

function dibujarNodo(l, n, x, y) {
	l.ficha(n.id, x, y, {
		h: NODO.h, campos: [{ nombre: 'dato', texto: n.v, w: NODO.dato }, { nombre: 'sig', enlace: true, nulo: !n.sig, w: NODO.enlace }]
	});
}

/** Los últimos desapilados, apuntados en una hoja: el primero en salir, arriba. */
function dibujarSalidas(l, m, x, y) {
	const renglon = 32;
	const [w, h] = [104, SALIDAS_VISIBLES * renglon + 12];
	const olvidados = m.sacados - m.salidas.length;
	l.rotulo('salidas.titulo', x - w / 2, y - h / 2 - 16, 'Desapilados', { clase: 'titulo', ancla: 'inicio' });
	l.region('salidas', x, y, w, h);
	if (m.salidas.length === 0) {
		l.rotulo('salidas.nadie', x, y, 'ninguno aún');
	}
	m.salidas.forEach((dato, i) => {
		const cy = y - h / 2 + 6 + (i + 0.5) * renglon;
		l.rotulo(`salidas.${olvidados + i + 1}`, x - w / 2 + 26, cy, `${olvidados + i + 1}.º`, { ancla: 'fin' });
		l.valor(dato, x + 16, cy, { w: 52, h: 26 });
	});
}

/** Sitio fijo para lo que aparece y desaparece, y así el dibujo no salta. */
function reservar(l, x1, y1, y2) {
	l.reserva('sitio', x1, (y1 + y2) / 2, 0, y2 - y1);
}
