// Cada fila es una tabla: guarda los prefijos de ese nivel. Encima de las tablas
// se ve el árbol que forman, con los números abajo, en su lista. A la izquierda,
// los prefijos del número que se busca, cada uno a la altura de su tabla.

import { CIFRAS } from './modelo.js';

const ANCHO = { paso: 100, hoja: 52, margen: 48, columna: 66, rotulo: 62 };
const ESTRECHO = { paso: 62, hoja: 42, margen: 28, columna: 52, rotulo: 52 };
const NIVEL = 66;
const FILA = 46;
/** Donde caben al menos tres números, para que el dibujo no baile al crecer. */
const MINIMO = 3;

export function dibujar(l, m) {
	const medidas = l.estrecho ? ESTRECHO : ANCHO;
	const hojas = m.hojas();
	const sitios = colocar(m, hojas, medidas);
	dibujarTablas(l, hojas.length, medidas);
	dibujarArbol(l, m.raiz, sitios, medidas);
	hojas.forEach(h => dibujarHoja(l, h, sitios, hojas, medidas));
	dibujarConsulta(l, m, medidas);
}

/** Los números van repartidos de izquierda a derecha y cada nodo, centrado sobre sus hijos. */
function colocar(m, hojas, { paso }) {
	const sitios = new Map();
	const inicio = Math.max(0, MINIMO - hojas.length) * paso / 2;
	hojas.forEach((h, i) => sitios.set(h.id, { x: inicio + i * paso, y: CIFRAS * NIVEL }));
	const poner = nodo => {
		if (!sitios.has(nodo.id)) {
			const xs = nodo.hijos.filter(Boolean).map(poner);
			const x = xs.length ? (xs[0] + xs.at(-1)) / 2 : (MINIMO - 1) * paso / 2;
			sitios.set(nodo.id, { x, y: nodo.prefijo.length * NIVEL });
		}
		return sitios.get(nodo.id).x;
	};
	poner(m.raiz);
	return sitios;
}

function dibujarTablas(l, cuantas, { paso, margen, rotulo }) {
	const x1 = -margen;
	const x2 = (Math.max(MINIMO, cuantas) - 1) * paso + margen;
	for (let n = 0; n <= CIFRAS; n++) {
		const extra = n === CIFRAS ? 20 : 0;
		const y = n * NIVEL + extra / 2;
		l.region(`tabla${n}`, (x1 + x2) / 2, y, x2 - x1, FILA + extra);
		l.rotulo(`tabla${n}.nombre`, x1 - rotulo / 2, n * NIVEL, `nivel ${n}`);
	}
	l.rotulo('tablas.nombre', x2, -FILA / 2 - 14, 'Una tabla por nivel', { clase: 'titulo', ancla: 'fin' });
}

function dibujarArbol(l, nodo, sitios, medidas) {
	const { x, y } = sitios.get(nodo.id);
	l.nodo(nodo.id, x, y, { texto: nodo.prefijo || 'raíz', forma: 'caja', h: 32, w: medidas.hoja - 6 });
	nodo.hijos.forEach((hijo, cifra) => {
		if (!hijo) {
			return;
		}
		if (hijo.hijos) {
			dibujarArbol(l, hijo, sitios, medidas);
		}
		l.arista(`${nodo.id}.h${cifra}`, nodo.id, hijo.id, { puerto: 'abajo', puertoFin: 'arriba', flecha: false });
	});
	if (nodo.atajo) {
		// Sale por el lado del hijo que falta y baja por fuera del árbol.
		const lado = nodo.hijos[1] ? -1 : 1;
		l.arista(`${nodo.id}.atajo`, nodo.id, nodo.atajo.id, {
			puerto: lado > 0 ? 'der' : 'izq', puertoFin: { lado: 'arriba', dx: lado * 16 }, ruta: 'arco', curva: -lado * 0.18, tono: 'b', trazo: 'discontinuo'
		});
	}
}

function dibujarHoja(l, hoja, sitios, hojas, { hoja: w }) {
	const { x, y } = sitios.get(hoja.id);
	l.nodo(hoja.id, x, y, { texto: hoja.v, forma: 'caja', w, h: 36, tono: 'a', pie: hoja.prefijo });
	if (hoja.fuera) {
		return;
	}
	for (const [campo, sentido, dy] of [['sig', 1, -6], ['ant', -1, 6]]) {
		const vecina = hoja[campo];
		if (!vecina) {
			continue;
		}
		const contigua = hojas[hojas.indexOf(hoja) + sentido] === vecina;
		const [sale, llega] = sentido > 0 ? ['der', 'izq'] : ['izq', 'der'];
		l.arista(`${hoja.id}.${campo}`, hoja.id, vecina.id, contigua
			? { puerto: { lado: sale, dy }, puertoFin: { lado: llega, dy } }
			// Si hay otra en medio, el enlace pasa por debajo, sin tapar las cifras.
			: { ruta: 'bajo', puerto: { lado: 'abajo', dx: 8, dy: 22 }, puertoFin: { lado: 'abajo', dx: -8, dy: 22 }, desvio: sentido > 0 ? 6 : 16 });
	}
}

/** Los prefijos del número: en verde los que están seguro, apagados los que no, y en blanco los dudosos. */
function dibujarConsulta(l, { consulta, tablas }, { margen, columna, rotulo }) {
	const x = -margen - rotulo - columna / 2 - 6;
	l.reserva('consulta', x, CIFRAS * NIVEL / 2, columna, CIFRAS * NIVEL + FILA + 40);
	if (!consulta) {
		return;
	}
	const { v, prefijos, desde, hasta } = consulta;
	l.rotulo('consulta.titulo', x - columna / 2, -FILA / 2 - 14, `Prefijos de ${v}`, { clase: 'titulo', ancla: 'inicio' });
	// Al acabar la búsqueda, los prefijos que se van creando también se ponen en verde.
	const esta = (prefijo, n) => n <= desde || (desde === hasta && prefijo in tablas[n]);
	prefijos.forEach((prefijo, n) => {
		const tono = esta(prefijo, n) ? 'c' : n > hasta ? 'tenue' : 'normal';
		l.casilla(`cifras${n}`, x, n * NIVEL, { w: columna, h: 34, texto: prefijo || 'raíz', tono });
	});
}
