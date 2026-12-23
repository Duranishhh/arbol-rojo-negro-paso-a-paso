// De arriba abajo: la clave que se trata y cómo se parte su huella, los corchetes
// de racimos y tramos, la tabla y los tres bits de cada casilla. Debajo del todo,
// lo que el filtro no tiene: la lista de claves añadidas de verdad.

import { CASILLAS, conDosCifras } from './modelo.js';

const TONOS = ['a', 'b', 'c', 'd'];
const tonoDe = q => TONOS[q % TONOS.length];

const ALTO = 46;
const ALTO_BIT = 26;
const PANEL = -140;
const RACIMO = -86;
const TRAMO = -50;
const BITS = [['o', 'ocupada', 'ocupada'], ['k', 'continua', 'continúa'], ['d', 'desplazada', 'desplazada']];

const PRIMER_BIT = 44;
const SALTO_BIT = 30;
const LISTA = 186;

export function dibujar(l, m) {
	const w = l.estrecho ? 36 : 66;
	const x = p => (p - (CASILLAS - 1) / 2) * w;
	const ancho = CASILLAS * w;
	l.reserva('sitio', 0, PANEL / 2, ancho, -PANEL + 70);
	dibujarTabla(l, m, w, x);
	dibujarBits(l, m, w, x);
	dibujarCorchetes(l, m, w, x);
	if (m.actual) {
		dibujarPanel(l, m);
	}
	if (m.actual?.partida) {
		l.puntero('natural', `d[${m.actual.q}]`, { lado: 'abajo', texto: 'casilla natural' });
	}
	dibujarLista(l, m, ancho);
}

function dibujarTabla(l, m, w, x) {
	m.casillas.forEach(({ dato }, p) => {
		l.casilla(`c[${p}]`, x(p), 0, { w, h: ALTO, indice: p, ladoIndice: 'arriba', tono: dato ? 'normal' : 'vacio' });
		if (dato) {
			l.valor(dato, x(p), 0, { w: w - 8, h: ALTO - 12, tono: tonoDe(dato.q), exacto: true });
		}
	});
	l.rotulo('nombre.restos', x(0) - w / 2 - 8, 0, 'resto', { ancla: 'fin' });
}

function dibujarBits(l, m, w, x) {
	BITS.forEach(([id, campo, titulo], fila) => {
		const y = PRIMER_BIT + fila * SALTO_BIT;
		m.casillas.forEach((casilla, p) => {
			l.casilla(`${id}[${p}]`, x(p), y, { w: w - 4, h: ALTO_BIT, texto: casilla[campo], tono: casilla[campo] ? 'normal' : 'vacio', mono: !casilla[campo] });
		});
		l.rotulo(`nombre.${id}`, x(0) - w / 2 - 8, y, titulo, { ancla: 'fin' });
	});
}

/** El racimo de un solo resto no se marca: no hay nada empujado. */
function dibujarCorchetes(l, m, w, x) {
	const corchete = (id, posiciones, y, texto) => partirEnElBorde(posiciones).forEach((trozo, i) => {
		l.tramo(`${id}.${i}`, x(trozo[0]) - w / 2 + 3, x(trozo.at(-1)) + w / 2 - 3, y, texto);
	});
	m.tramos().forEach(({ q, posiciones }) => corchete(`tramo${q}`, posiciones, TRAMO, `del ${q}`));
	m.racimos().filter(r => r.posiciones.length > 1).forEach(r => corchete(`racimo${r.posiciones[0]}`, r.posiciones, RACIMO, 'racimo'));
}

/** Lo que pasa de la última casilla a la primera se dibuja con dos corchetes. */
function partirEnElBorde(posiciones) {
	const corte = posiciones.indexOf(0);
	return corte > 0 ? [posiciones.slice(0, corte), posiciones.slice(corte)] : [posiciones];
}

/** Clave, huella y sus dos partes. Lo que ya se ha guardado deja aquí su copia escrita. */
function dibujarPanel(l, { actual, claves, casillas }) {
	const { clave, huella, q, dato, partida } = actual;
	const pieza = (id, cx, titulo, opciones) => {
		l.rotulo(`${id}.nombre`, cx, PANEL - 33, titulo);
		l.casilla(id, cx, PANEL, { w: 54, h: 40, ...opciones });
	};
	const enLista = claves.some(d => d.id === clave.id);
	pieza('clave', -150, 'clave', { texto: enLista ? clave.v : undefined });
	if (!enLista) {
		l.valor(clave, -150, PANEL, { w: 44, h: 30 });
	}
	pieza('huella', -40, 'huella', { texto: conDosCifras(huella) });
	l.arista('clave.huella', 'clave', 'huella');
	if (!partida) {
		return;
	}
	const guardado = casillas.some(c => c.dato?.id === dato.id);
	pieza('cociente', 76, 'cociente', { texto: q, tono: tonoDe(q) });
	pieza('resto', 144, 'resto', { texto: guardado ? dato.v : undefined });
	if (!guardado) {
		l.valor(dato, 144, PANEL, { w: 44, h: 30, tono: tonoDe(q) });
	}
	l.arista('huella.partes', 'huella', 'cociente');
}

function dibujarLista(l, { claves }, ancho) {
	const hueco = Math.min(ancho / 8, 62);
	l.region('lista', 0, LISTA, ancho, 42, { trazo: 'discontinuo' });
	claves.forEach((dato, i) => l.valor(dato, (i - (claves.length - 1) / 2) * hueco, LISTA, { w: 36, h: 28, exacto: true }));
	if (claves.length === 0) {
		l.rotulo('ninguna', 0, LISTA, 'ninguna todavía');
	}
	const frases = ['Claves añadidas. El filtro no las guarda:', 'están aquí para que puedas comprobar si acierta.'];
	(l.estrecho ? frases : [frases.join(' ')]).forEach((t, i) => l.rotulo(`nota.${i}`, 0, LISTA + 37 + i * 20, t));
}
