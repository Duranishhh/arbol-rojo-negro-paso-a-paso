// La misma memoria dos veces: arriba, las casillas con sus direcciones, que es
// lo que hay de verdad; abajo, las cajas y flechas con las que se razona.

import { CELDA } from '../../../vista/medidas.js';
import { ANTES, BYTES, NOMBRES, NULO, TIRA } from './modelo.js';

const SEPARACION = 36;

// En pantallas estrechas, los punteros van encima de las casillas y no a su lado,
// y tras el bloque se enseñan pocas casillas ajenas para que todas se lean.
const SITIOS = {
	ancha: { titulo: 'A lo ancho', punteros: 0, casillas: NOMBRES.length * CELDA + SEPARACION, w: CELDA, despues: TIRA, hueco: 36 },
	estrecha: { titulo: 'Estrecha', punteros: -94, casillas: 0, w: 44, despues: 2, hueco: 22 }
};

const vistasDe = dibujar => Object.fromEntries(Object.entries(SITIOS).map(([id, sitio]) => [id, { titulo: sitio.titulo, dibujar: (l, m) => dibujar(l, m, sitio) }]));

export const vistasNodos = vistasDe(dibujarNodos);
export const vistasBloque = vistasDe(dibujarBloque);

/** Alturas fijas: así nada se mueve cuando varios punteros se apilan sobre un nodo. */
function dibujarNodos(l, m, sitio) {
	l.rotulo('titulo:memoria', 0, sitio.punteros - 68, 'La memoria', { clase: 'titulo', ancla: 'inicio' });
	dibujarPunteros(l, m, sitio.punteros);
	m.restos.forEach((_, hueco) => dibujarHueco(l, m, hueco, sitio));
	l.rotulo('titulo:cajas', 0, Y_CAJAS - 134, 'Lo mismo, con cajas y flechas', { clase: 'titulo', ancla: 'inicio' });
	dibujarCajas(l, m, sitio.hueco);
}

// ---- Casillas -------------------------------------------------------------------

function dibujarPunteros(l, m, y) {
	NOMBRES.forEach((nombre, i) => {
		const x = (i + 0.5) * CELDA;
		l.casilla(`caja:${nombre}`, x, y, { lados: ['izq', 'ninguno', 'der'][i] });
		l.rotulo(`nombre:${nombre}`, x, y - CELDA / 2 - 14, nombre, { clase: 'fuerte' });
		dibujarEnlace(l, m.punteros[nombre], x, y);
	});
}

/** Las direcciones van sobre azul, para no confundirlas con los datos. */
function dibujarEnlace(l, enlace, x, y, tono = enlace.v === NULO ? 'normal' : 'a') {
	l.valor(enlace, x, y, { w: 36, tono });
}

function dibujarHueco(l, m, hueco, { casillas, w }) {
	const nodo = m.nodos.find(n => n.hueco === hueco);
	const escrito = nodo?.dato ? nodo : m.restos[hueco];
	const x = casillas + (2 * hueco + 0.5) * w;
	const lados = [hueco === 0 ? 'izq' : 'ninguno', hueco === m.restos.length - 1 ? 'der' : 'ninguno'];
	[0, 1].forEach(k => l.casilla(`m[${2 * hueco + k}]`, x + k * w, 0, { w, indice: m.direccion(hueco) + k * BYTES, lados: lados[k], tono: nodo ? 'normal' : 'vacio' }));
	if (escrito) {
		const tono = escrito === nodo ? undefined : 'tenue';
		l.valor(escrito.dato, x, 0, { w: 36, tono });
		dibujarEnlace(l, escrito.sig, x + w, 0, tono);
	}
	if (nodo) {
		const perdido = m.sabidos.includes(nodo.id);
		l.tramo(`nodo:${nodo.id}`, x - w / 2 + 5, x + 1.5 * w - 5, -CELDA / 2 - 9, perdido ? 'nodo perdido' : 'nodo');
	}
}

// ---- Cajas y flechas ---------------------------------------------------------------

const ANCHO = 80;
const PRIMERA = 116;
const Y_CAJAS = 206;

function dibujarCajas(l, m, separacion) {
	const cajas = enCadena(cajasDe(m));
	const puesto = new Map(cajas.map((c, i) => [c.dir, i]));
	cajas.forEach((c, i) => {
		l.ficha(c.id, PRIMERA + i * (ANCHO + separacion), Y_CAJAS, {
			campos: [{ nombre: 'dato', texto: c.texto }, c.sig ? { nombre: 'sig', enlace: true, nulo: c.sig.v === NULO } : { nombre: 'sig', texto: '?', w: 28 }],
			insignia: c.dir, tono: c.liberada ? 'tenue' : 'normal'
		});
		if (c.aviso) {
			l.rotulo(`aviso:${c.id}`, PRIMERA + i * (ANCHO + separacion) + 14, Y_CAJAS - 36, c.aviso, { ancla: 'inicio' });
		}
	});
	let rodeos = 0;
	cajas.forEach((c, i) => {
		const j = puesto.get(c.sig?.v);
		if (j === i + 1) {
			l.arista(`${c.id}.sig`, c.id, cajas[j].id, { puerto: 'sig', puertoFin: 'izq' });
		}
		else if (j !== undefined) {
			l.arista(`${c.id}.sig`, c.id, cajas[j].id, { puerto: 'sig', puertoFin: 'abajo', ruta: 'bajo', desvio: 11 * rodeos++ });
		}
	});
	dibujarNombres(l, m, cajas, puesto);
}

function dibujarNombres(l, m, cajas, puesto) {
	if (NOMBRES.some(p => m.punteros[p].v === NULO)) {
		l.nulo('nulo', 24, Y_CAJAS, { texto: NULO });
	}
	// El rótulo negro no admite el color de un estado: señalado, va en blanco.
	for (const nombre of NOMBRES) {
		const { v } = m.punteros[nombre];
		l.puntero(nombre, v === NULO ? 'nulo' : cajas[puesto.get(v)].id, { fijo: !l.estados.has(`puntero:${nombre}`), lado: 'arriba' });
	}
}

/** Los nodos vivos y los sitios ya liberados a los que alguien sigue señalando. */
function cajasDe(m) {
	const vivas = m.nodos.map(n => ({
		id: n.id, dir: m.direccion(n.hueco), texto: n.dato ? n.v : '?', sig: n.sig, aviso: m.sabidos.includes(n.id) ? 'perdido' : undefined
	}));
	const senaladas = new Set(m.guardianes().map(g => g.enlace.v));
	const liberadas = m.restos.filter(r => r && senaladas.has(m.direccion(r.hueco)) && !m.nodos.some(n => n.hueco === r.hueco)).map(r => ({
		id: r.id, dir: m.direccion(r.hueco), texto: r.v, sig: null, aviso: 'liberado', liberada: true
	}));
	return [...vivas, ...liberadas];
}

/** En el orden de las flechas. Mover un puntero no cambia el orden; un enlace, sí. */
function enCadena(cajas) {
	const orden = [];
	const recorrer = caja => {
		for (let c = caja; c && !orden.includes(c); c = cajas.find(x => x.dir === c.sig?.v)) {
			orden.push(c);
		}
	};
	cajas.filter(c => !cajas.some(o => o !== c && o.sig?.v === c.dir)).forEach(recorrer);
	// Lo que queda da vueltas en círculo y no tiene primero.
	cajas.forEach(recorrer);
	return orden;
}

// ---- Bloque seguido ------------------------------------------------------------------

function dibujarBloque(l, m, sitio) {
	l.grupo('memoria', 'La memoria', g => dibujarTira(g, m, sitio));
	// Se reserva el sitio de la cuenta aunque no esté, para que la fila no salte.
	const separacion = m.calculo > 0 ? 24 : 62;
	l.grupo('cajas', 'Lo mismo, visto como una fila', g => {
		const { x1 } = g.fila('b', m.datos, {});
		g.puntero('bloque', 'b[0]', { fijo: !g.estados.has('puntero:bloque'), lado: 'izq' });
		g.rotulo('posicion', x1 - 12, CELDA / 2 + 13, 'posición', { ancla: 'fin' });
	}, { separacion, alinear: 'inicio' });
}

function dibujarTira(l, m, { punteros: y, casillas, w, despues }) {
	const n = m.datos.length;
	const total = Math.min(TIRA, ANTES + n + despues);
	const primera = casillas && CELDA + SEPARACION;
	const izquierda = posicion => primera + (ANTES + posicion) * w;
	l.casilla('caja:bloque', CELDA / 2, y);
	l.rotulo('nombre:bloque', CELDA / 2, y - CELDA / 2 - 14, 'bloque', { clase: 'fuerte' });
	l.valor(m.enlace, CELDA / 2, y, { tono: 'a' });
	for (let i = 0; i < total; i++) {
		const posicion = i - ANTES;
		const x = izquierda(posicion) + w / 2;
		const nuestra = posicion >= 0 && posicion < n;
		const dato = nuestra ? m.datos[posicion] : null;
		l.casilla(`m[${i}]`, x, 0, {
			w, indice: m.direccion(posicion), lados: i === 0 ? 'izq' : i === total - 1 ? 'der' : 'ninguno', tono: dato ? 'normal' : nuestra ? 'vacio' : 'borrada'
		});
		if (dato) {
			l.valor(dato, x, 0, { w: 36 });
		}
	}
	l.tramo('bloque', izquierda(0) + 3, izquierda(n) - 3, -CELDA / 2 - 9, 'el bloque');
	if (m.calculo > 0) {
		l.tramo('salto', izquierda(0), izquierda(m.calculo), CELDA / 2 + 30, `${m.calculo} × ${BYTES} = ${m.calculo * BYTES}`, { lado: 'abajo' });
	}
}
