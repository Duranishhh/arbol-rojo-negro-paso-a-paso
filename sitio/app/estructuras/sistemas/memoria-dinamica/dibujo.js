// La memoria es una tira en la que cada trozo mide lo que ocupa. Encima va lo que
// une los huecos (la lista) o los trozos (las mitades); debajo, el bloque que
// busca sitio, puesto bajo el hueco que se está probando para ver si cabe.

import { fin } from './modelo.js';

const ALTO = 60;
const Y_PETICION = 122;
const NIVEL = 33;

export function dibujarLista(l, m) {
	const escala = medidas(l, m, 656);
	dibujarTira(l, m, escala);
	dibujarEnlaces(l, m);
	dibujarPeticion(l, m, escala);
	if (m.mejor) {
		l.ancla('bajo-mejor', centro(m.mejor, escala), ALTO / 2 + 18);
		l.puntero('mejor', 'bajo-mejor', { texto: 'el mejor', lado: 'abajo' });
	}
	dibujarResumen(l, m, escala, -ALTO / 2 - 62);
}

export function dibujarMitades(l, m) {
	const escala = medidas(l, m, 768);
	dibujarTira(l, m, escala);
	dibujarArbol(l, m, escala);
	dibujarPeticion(l, m, escala);
	dibujarResumen(l, m, escala, alturaDe(m.total) - 32);
}

function medidas(l, m, holgado) {
	const ancho = l.estrecho ? 400 : holgado;
	return { ancho, u: ancho / m.total };
}

const centro = (trozo, { u }) => (trozo.inicio + trozo.tam / 2) * u;

// ---- La tira ---------------------------------------------------------------------

function dibujarTira(l, m, escala) {
	const { u } = escala;
	m.trozos.forEach(t => (t.libre
		? l.casilla(t.id, centro(t, escala), 0, { w: t.tam * u, h: ALTO, texto: t.tam, tono: 'vacio', lados: ladosDe(t, m) })
		: dibujarBloque(l, t, t.inicio * u, 0, { u, h: ALTO, lados: ladosDe(t, m) })));
	for (let i = 0; i < m.total; i++) {
		// Si las casillas son muy estrechas, solo cabe el número de algunas.
		if (u >= 20 || i % 4 === 0) {
			l.rotulo(`n${i}`, (i + 0.5) * u, ALTO / 2 + 14, i, { clase: 'mono' });
		}
	}
	// Sitio para la petición: así el dibujo no salta cuando aparece.
	l.reserva('sitio', m.total * u / 2, Y_PETICION, m.total * u, 44);
}

function ladosDe(t, m) {
	return t.tam === m.total ? 'todos' : t.inicio === 0 ? 'izq' : fin(t) === m.total ? 'der' : 'ninguno';
}

/** Lo que se pidió, con su letra y su tamaño, y rayado lo que sobra dentro. */
function dibujarBloque(l, b, x, y, { u, h, lados = 'todos' }) {
	const usa = b.usa * u;
	const sobra = (b.tam - b.usa) * u;
	const izq = lados === 'todos' || lados === 'izq';
	const der = lados === 'todos' || lados === 'der';
	l.casilla(b.id, x + usa / 2, y, {
		w: usa, h, texto: b.v, tono: 'a', esquina: u * b.usa >= 26 ? b.usa : undefined,
		lados: sobra === 0 ? lados : izq ? 'izq' : 'ninguno'
	});
	if (sobra > 0) {
		l.casilla(`${b.id}.sobra`, x + usa + sobra / 2, y, { w: sobra, h, tono: 'borrada', lados: der ? 'der' : 'ninguno', estado: l.estados.get(b.id) });
	}
}

// ---- La petición -------------------------------------------------------------------

function dibujarPeticion(l, m, escala) {
	const b = m.peticion;
	if (!b) {
		return;
	}
	const { u, ancho } = escala;
	const w = b.tam * u;
	const x = m.prueba ? Math.min(m.prueba.inicio * u, ancho - w) : (ancho - w) / 2;
	dibujarBloque(l, b, x, Y_PETICION, { u, h: 44 });
	if (m.prueba) {
		// Los bordes del hueco, prolongados, enseñan si el bloque se sale.
		[m.prueba.inicio, fin(m.prueba)].forEach((i, k) => l.linea(`borde${k}`, i * u, ALTO / 2 + 26, i * u, Y_PETICION + 26, { tono: 'tenue' }));
	}
}

// ---- La lista de huecos ----------------------------------------------------------------

function dibujarEnlaces(l, m) {
	l.ficha('lista', -52, 0, { campos: [{ nombre: 'sig', enlace: true, nulo: !m.primero, w: 34 }], h: 34 });
	l.rotulo('lista.nombre', -52, 32, 'huecos');
	let origen = { id: 'lista', puerto: 'sig' };
	for (let h = m.primero; h; h = h.sig) {
		l.arista(`${origen.id}.sig`, origen.id, h.id, { puerto: origen.puerto, puertoFin: { lado: 'arriba', dx: -5 }, ruta: 'sobre' });
		origen = { id: h.id, puerto: { lado: 'arriba', dx: 5 } };
	}
}

// ---- Las mitades -------------------------------------------------------------------------

/** Cada tamaño tiene su altura: el mayor, arriba. */
const alturaDe = tam => -ALTO / 2 - NIVEL * Math.log2(tam);

function dibujarArbol(l, m, { u }) {
	const partidos = m.partidos();
	const enSuSitio = (inicio, tam) => partidos.find(p => p.inicio === inicio && p.tam === tam) || m.trozos.find(t => t.inicio === inicio);
	partidos.forEach(p => l.nodo(p.id, (p.inicio + p.tam / 2) * u, alturaDe(p.tam), { texto: p.tam, forma: 'caja', w: Math.min(34, p.tam * u - 4), h: 24, tono: 'tenue' }));
	partidos.forEach(({ id, inicio, tam }) => [inicio, inicio + tam / 2].forEach((desde, i) => {
		const hijo = enSuSitio(desde, tam / 2);
		// El dibujo de un bloque son dos casillas si le sobra algo: se apunta al centro de las dos.
		const puertoFin = hijo.usa < hijo.tam ? { dx: (hijo.tam - hijo.usa) * u / 2, dy: -ALTO / 2 } : 'arriba';
		l.arista(`${id}.${i}`, id, hijo.id, { puerto: 'abajo', puertoFin, flecha: false });
	}));
	l.reserva('sitio-arbol', m.total * u / 2, alturaDe(m.total), 40, 24);
}

// ---- El resumen ----------------------------------------------------------------------------

function dibujarResumen(l, m, { ancho }, y) {
	const sinUsar = m.bloques.reduce((suma, b) => suma + b.tam - b.usa, 0);
	l.rotulo('libres', 0, y, `Casillas libres: ${m.libres}. El hueco mayor: ${m.mayor}.`, { ancla: 'inicio' });
	if (sinUsar > 0) {
		l.rotulo('sinUsar', ancho, y, `Reservadas sin usar: ${sinUsar}`, { ancla: 'fin' });
	}
}
