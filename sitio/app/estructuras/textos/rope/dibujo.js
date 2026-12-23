// Las hojas van seguidas en una fila, como se lee el texto. Cada nodo se pone
// encima de la frontera entre sus dos lados, y tan alto como lo que cuelga de él:
// así un trozo que se suelta o se une no cambia de sitio.

import { esHoja, alturaDe, largoDe } from './modelo.js';
import { visible } from './letras.js';

const NODO = 40;
const ALTO_HOJA = 36;
/** De la última letra de una hoja a su borde, entre dos hojas y en un corte. */
const BORDE = 5;
const ENTRE_HOJAS = 8;
const EN_UN_CORTE = 40;

export function dibujar(l, m) {
	dibujarCuerda(l, m, { paso: 24, todas: true });
}

/** Para pantallas estrechas: letras más juntas y solo la posición de la primera de cada hoja. */
export function dibujarEstrecho(l, m) {
	// Un texto largo se aprieta un poco más, para que no haya que encoger el dibujo.
	dibujarCuerda(l, m, { paso: m.largo > 23 ? 15 : 18, todas: false });
}

function dibujarCuerda(l, m, { paso, todas }) {
	if (m.trozos.length === 0) {
		l.nulo('vacia', 0, 0, { texto: 'cuerda vacía' });
		return;
	}
	const sitios = colocar(m, paso);
	const nivel = m.altura > 5 ? 46 : 60;
	let desde = 0;
	for (const trozo of m.trozos) {
		dibujarNodo(l, trozo, sitios, nivel, desde);
		desde += largoDe(trozo);
	}
	dibujarHojas(l, m, sitios, paso, todas);
	m.cortes.forEach((corte, i) => {
		const x = sitios.frontera(corte);
		l.linea(`corte.${i}`, x, -m.altura * nivel - NODO / 2 - 6, x, ALTO_HOJA / 2 + 26, { estado: 'comparando' });
	});
	m.tramos.forEach(({ desde: primera, hasta, texto, estado }, i) => {
		l.tramo(`tramo.${i}`, sitios.letra(primera) - paso / 2, sitios.letra(hasta - 1) + paso / 2, ALTO_HOJA / 2 + 32, texto, { lado: 'abajo', estado });
	});
	dibujarNota(l, m, sitios.ancho / 2, ALTO_HOJA / 2 + 78, todas);
}

// ---- Dónde va cada cosa -----------------------------------------------------------

/** Centro de cada letra y de cada hoja, y la frontera que hay antes de cada posición. */
function colocar(m, paso) {
	const letras = [];
	const hojas = new Map();
	const fronteras = new Map();
	let x = 0;
	for (const hoja of m.hojas) {
		const n = letras.length;
		if (n > 0) {
			const hueco = m.cortes.includes(n) ? EN_UN_CORTE : ENTRE_HOJAS;
			fronteras.set(n, x + hueco / 2);
			x += hueco;
		}
		const w = hoja.letras.length * paso + 2 * BORDE;
		hojas.set(hoja.id, { x: x + w / 2, w });
		hoja.letras.forEach((_, i) => letras.push(x + BORDE + (i + 0.5) * paso));
		x += w;
	}
	return {
		ancho: x,
		letra: i => letras[i],
		hoja: hoja => hojas.get(hoja.id),
		// Un corte que aún cae dentro de una hoja pasa entre dos letras.
		frontera: i => fronteras.get(i) ?? letras[i] - paso / 2
	};
}

// ---- Piezas -------------------------------------------------------------------------

/** Dibuja lo que cuelga de un nodo. «desde» es la posición de su primera letra en el texto. */
function dibujarNodo(l, nodo, sitios, nivel, desde) {
	if (esHoja(nodo)) {
		const { x, w } = sitios.hoja(nodo);
		l.nodo(nodo.id, x, 0, { forma: 'caja', w, h: ALTO_HOJA });
		return;
	}
	const medio = desde + nodo.peso;
	l.nodo(nodo.id, sitios.frontera(medio), -alturaDe(nodo) * nivel, { texto: nodo.peso, w: NODO, h: NODO });
	for (const [lado, hijo, primera] of [['izq', nodo.izq, desde], ['der', nodo.der, medio]]) {
		dibujarNodo(l, hijo, sitios, nivel, primera);
		l.arista(`${nodo.id}.${lado}`, nodo.id, hijo.id, { flecha: false, puertoFin: esHoja(hijo) ? 'arriba' : undefined });
	}
}

/** Las letras encima de sus hojas y, debajo, la posición que tienen en el texto. */
function dibujarHojas(l, m, sitios, paso, todas) {
	let i = 0;
	for (const hoja of m.hojas) {
		hoja.letras.forEach((letra, k) => {
			l.valor(letra, sitios.letra(i), 0, { w: paso - 1, h: ALTO_HOJA - 10, texto: visible(letra), exacto: true });
			if (todas || k === 0) {
				l.rotulo(`posicion.${i}`, sitios.letra(i), ALTO_HOJA / 2 + 13, i, { clase: 'mono' });
			}
			i++;
		});
	}
}

function dibujarNota(l, m, x, y, enUnaLinea) {
	const nota = ['En cada nodo, su peso: cuántas letras cuelgan de su lado izquierdo.', 'El punto · es un espacio.'];
	if (enUnaLinea) {
		l.rotulo('nota', x, y, nota.join(' '));
	}
	else {
		nota.forEach((linea, i) => l.rotulo(`nota.${i}`, x, y + i * 18, linea));
	}
}
