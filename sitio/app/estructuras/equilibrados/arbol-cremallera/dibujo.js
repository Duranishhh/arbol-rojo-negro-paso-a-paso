// Cada nodo tiene su columna, en orden de valor. Así el corte de la cremallera es
// una línea vertical, y al abrir o cerrar solo se mueven los enlaces.

import { anchoNodo } from '../../../vista/medidas.js';

const FILA = 68;

/** Lo más cerca que puede pasar un enlace del centro de un nodo al que no une. */
const HOLGURA = 32;

/** La altura de cada nodo es su rango: un nodo no se mueve mientras dura la operación. */
export function porRangos(l, m) {
	const { columnas, x } = colocarColumnas(l, m);
	const fila = c => -c.rango * FILA;
	const flota = m.nuevo && apartarDeEnlaces(m, x, fila);
	dibujar(l, m, columnas, x, c => (c === m.nuevo ? flota : fila(c)), i => -i * FILA);
	if (!l.estrecho) {
		const mayor = Math.max(0, ...columnas.map(c => c.rango));
		for (let k = 0; k <= mayor; k++) {
			l.rotulo(`rango${k}`, -46, -k * FILA, `Rango ${k}`, { ancla: 'fin' });
		}
	}
}

/** Como se dibuja cualquier árbol: cada hijo, un nivel por debajo de su padre. */
export function porNiveles(l, m) {
	const { columnas, x } = colocarColumnas(l, m);
	const niveles = new Map();
	const bajar = (n, k) => {
		if (n) {
			niveles.set(n.id, k);
			bajar(n.izq, k + 1);
			bajar(n.der, k + 1);
		}
	};
	bajar(m.raiz, 0);
	m.sueltas.forEach(n => bajar(n, m.corte.suelta));
	bajar(m.nuevo, m.raiz ? -1 : 0);
	dibujar(l, m, columnas, x, c => (niveles.get(c.id) ?? c.nivel) * FILA, i => (niveles.get(m.nuevo.id) + m.nuevo.rango - i) * FILA);
}

/** Altura del nodo sin colgar: si un enlace pasa por su sitio, flota encima para que no parezca suyo. */
function apartarDeEnlaces(m, x, y) {
	const colgados = m.nodos();
	const caminos = enlacesDe(colgados, x, y).map(e => puntosDe(e, e.curva, x, y));
	let alto = y(m.nuevo);
	while (caminos.some(puntos => distancia(puntos, x(m.nuevo), alto) < HOLGURA + 8)) {
		alto -= 6;
	}
	return alto;
}

/** Una columna por nodo, y otra para el hueco del que se acaba de quitar. */
function colocarColumnas(l, m) {
	const columnas = [m.raiz, ...m.sueltas, m.nuevo].flatMap(n => m.nodos(n));
	if (m.corte && !columnas.some(n => n.turno === m.corte.turno)) {
		columnas.push(m.corte);
	}
	columnas.sort((a, b) => a.v - b.v || a.turno - b.turno);
	const paso = Math.max(0, ...columnas.map(c => anchoNodo(c.v))) + (l.estrecho ? 12 : 20);
	const puestos = new Map(columnas.map((c, i) => [c.turno, i * paso]));
	return { columnas, x: c => puestos.get(c.turno) };
}

function dibujar(l, m, columnas, x, y, piso) {
	const nodos = columnas.filter(c => c.id);
	if (m.corte) {
		dibujarCorte(l, x(m.corte), y(m.corte) + (m.raiz ? 0 : 34), Math.max(...columnas.map(y)));
	}
	for (const n of nodos) {
		l.nodo(n.id, x(n), y(n), { texto: n.v, insignia: n.rango, tono: tonoDe(m, n) });
	}
	// El que aún no cuelga de nadie se aparta él solo: los enlaces no lo rodean.
	for (const e of enlacesDe(nodos.filter(n => n !== m.nuevo), x, y)) {
		l.arista(e.id, e.de.id, e.a.id, { flecha: false, ...(e.curva && { ruta: 'arco', curva: e.curva }) });
	}
	// Las caras van debajo del nodo, como los pisos de una torre.
	m.caras.forEach((c, i) => l.nodo(c.id, x(m.nuevo), piso(i), { texto: 'cara', forma: 'caja', w: 46, h: 28 }));
	dibujarRaiz(l, m, x, y);
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}

/** Todos los enlaces entre estos nodos, con la curva justa para no rozar a los demás. */
function enlacesDe(nodos, x, y) {
	return nodos.flatMap(de => ['izq', 'der'].filter(lado => de[lado]).map(lado => {
		const enlace = { id: `${de.id}.${lado}`, de, a: de[lado] };
		const otros = nodos.filter(n => n !== de && n !== enlace.a);
		return { ...enlace, curva: elegirCurva(enlace, otros, x, y) };
	}));
}

/** Prueba primero la recta y luego arcos por encima, cada vez más altos. */
function elegirCurva(enlace, otros, x, y) {
	const sentido = x(enlace.a) < x(enlace.de) ? 1 : -1;
	let mejor = { curva: 0, hueco: -1 };
	for (let i = 0; i <= 20 && mejor.hueco < HOLGURA; i++) {
		const curva = sentido * i * 0.05;
		const puntos = puntosDe(enlace, curva, x, y);
		const hueco = Math.min(Infinity, ...otros.map(n => distancia(puntos, x(n), y(n))));
		if (hueco > mejor.hueco) {
			mejor = { curva, hueco };
		}
	}
	return mejor.curva;
}

/** Puntos por los que pasa un enlace, recto o en arco. */
function puntosDe({ de, a }, curva, x, y) {
	const [ancho, alto] = [x(a) - x(de), y(a) - y(de)];
	return Array.from({ length: 41 }, (_, i) => {
		const t = i / 40;
		const abre = 2 * t * (1 - t) * curva;
		return [x(de) + t * ancho - abre * alto, y(de) + t * alto + abre * ancho];
	});
}

const distancia = (puntos, x, y) => Math.min(...puntos.map(([px, py]) => Math.hypot(px - x, py - y)));

function tonoDe(m, n) {
	if (m.menores.includes(n.id)) {
		return 'a';
	}
	return m.mayores.includes(n.id) ? 'b' : 'normal';
}

function dibujarCorte(l, x, arriba, abajo) {
	l.linea('corte', x, arriba, x, abajo + 62, { tono: 'tenue' });
	l.rotulo('ladoMenores', x - 10, abajo + 50, 'menores', { ancla: 'fin' });
	l.rotulo('ladoMayores', x + 10, abajo + 50, 'mayores', { ancla: 'inicio' });
}

function dibujarRaiz(l, m, x, y) {
	if (m.raiz) {
		l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'arriba' });
		return;
	}
	const [cx, cy] = m.corte ? [x(m.corte), y(m.corte)] : [m.nuevo ? 110 : 0, 0];
	l.nulo('vacio', cx, cy, { texto: 'nulo' });
	l.puntero('raíz', 'vacio', { fijo: true, lado: 'arriba' });
}
