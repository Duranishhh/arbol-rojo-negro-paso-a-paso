import { medir } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';

const LETRA = 28;
const ALTO = 38;
const SEPARACION = 10;
// Entre las dos distancias de la bicola se deja un hueco mayor, para que se vea el corte.
const CORTE = 30;
// Altura de los títulos de las cubetas: deja sitio al anillo de las fichas señaladas.
const CABECERA = -9;

export function dibujarCeroUno(l, m, ajustes) {
	ponerGrafo(l, m, ajustes);
	if (m.origen !== null) {
		l.grupo('bicola', 'La bicola: se sale siempre por el frente', g => dibujarBicola(g, m), { separacion: 28 });
	}
}

export function dibujarDial(l, m, ajustes) {
	ponerGrafo(l, m, ajustes);
	if (m.cubetas.length > 0) {
		l.grupo('cubetas', null, g => dibujarCubetas(g, m), l.estrecho ? { separacion: 26 } : { donde: 'derecha', separacion: 50 });
	}
}

/** Las aristas de peso 0 van a trazos: por ellas se pasa gratis. */
function ponerGrafo(l, m, ajustes) {
	const provisional = new Set(Object.entries(m.previo).map(([v, previo]) => m.aristaEntre(previo, v)));
	dibujarGrafo(l, m, ajustes, {
		peso: true,
		insignia: v => (m.origen === null ? undefined : m.distancia[v.id] ?? '∞'),
		tonoArista: e => (m.camino.length === 0 && provisional.has(e) ? 'fuerte' : undefined),
		trazoArista: e => (e.peso === 0 ? 'discontinuo' : 'solido')
	});
}

const anchoNumero = fichas => Math.max(30, ...fichas.map(f => Math.ceil(medir(String(f.d))) + 14));

/** Cada ficha lleva el vértice y la distancia con la que espera. */
function ponerFicha(l, m, f, x, y, numero) {
	l.ficha(f.id, x, y, {
		campos: [{ nombre: 'dato', texto: f.v, w: LETRA }, { nombre: 'dato', texto: f.d, w: numero }], h: ALTO, tono: m.esVieja(f) ? 'tenue' : 'normal'
	});
}

function dibujarBicola(l, m) {
	const numero = anchoNumero(m.bicola);
	const ancho = LETRA + numero;
	if (m.bicola.length === 0) {
		l.casilla('nadie', 0, 0, { w: ancho, h: ALTO, tono: 'vacio' });
		l.reserva('sitio', 0, 30, ancho, 36);
		return;
	}
	let x = 0;
	m.bicola.forEach((f, i) => {
		if (i > 0) {
			x += ancho + (f.d === m.bicola[i - 1].d ? SEPARACION : CORTE);
		}
		ponerFicha(l, m, f, x, 0, numero);
	});
	l.puntero('frente', m.bicola[0].id, { fijo: true, lado: 'abajo' });
	l.puntero('final', m.bicola.at(-1).id, { fijo: true, lado: 'abajo' });
}

/** Una fila por cubeta: su número, la distancia que guarda ahora y sus fichas. */
function dibujarCubetas(l, m) {
	const salto = 46;
	const numero = anchoNumero(m.fichas());
	const ancho = LETRA + numero + SEPARACION;
	const sitios = Math.max(3, ...m.cubetas.map(c => c.length));
	const inicio = 112;
	// El sitio del puntero, para que el dibujo no salte cuando aparece.
	l.reserva('sitio', -56, 34, 76, 22);
	l.rotulo('cab.cubeta', 0, CABECERA, 'cubeta');
	l.rotulo('cab.distancia', 66, CABECERA, 'distancia');
	l.rotulo('cab.fichas', inicio, CABECERA, 'fichas que esperan', { ancla: 'inicio' });
	m.cubetas.forEach((cubeta, i) => {
		const y = 34 + i * salto;
		l.casilla(`cubeta[${i}]`, 0, y, { w: 34, h: ALTO, texto: i });
		l.rotulo(`guarda.${i}`, 66, y, m.distanciaDeCubeta(i), { clase: 'dato' });
		l.linea(`suelo.${i}`, inicio, y + salto / 2, inicio + sitios * ancho, y + salto / 2, { tono: 'tenue' });
		cubeta.forEach((f, k) => ponerFicha(l, m, f, inicio + (ancho - SEPARACION) / 2 + k * ancho, y, numero));
	});
	if (m.origen !== null) {
		l.puntero('turno', `cubeta[${m.turno}]`, { lado: 'izq' });
	}
}
