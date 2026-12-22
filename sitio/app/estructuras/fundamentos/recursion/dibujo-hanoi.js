import { dibujarPila, escribir, altoPila, MARGEN } from './dibujo.js';
import { POSTES, cuantos, encargoDe } from './modelo-hanoi.js';

const DISCO = 31;
const TONOS = ['b', 'c', 'd', 'normal', 'rojo'];
const PARTE = 122;
const W = 3 * PARTE + 12;
const H = 58;

const anchoDisco = v => 40 + 24 * v;
const paso = m => anchoDisco(m.discos) + 26;

/** Los postes a la izquierda y la pila a la derecha, sobre el mismo suelo. */
export function dibujar(l, m) {
	dibujarPostes(l, m);
	if (m.conPila) {
		dibujarEncargos(l, m, paso(m) * 1.5 + 24 + MARGEN + W / 2, 0);
	}
}

export function dibujarSoloPostes(l, m) {
	dibujarPostes(l, m);
}

/** La pila debajo, para pantallas estrechas. */
export function dibujarEnColumna(l, m) {
	dibujarPostes(l, m);
	if (m.conPila) {
		dibujarEncargos(l, m, MARGEN / 2, 122 + altoPila(m.discos, H));
	}
}

// ---- Postes y discos ----------------------------------------------------------------

function dibujarPostes(l, m) {
	const alto = m.discos * DISCO + 26;
	l.region('suelo', 0, 4, paso(m) * 3, 8, { tono: 'tinta' });
	POSTES.forEach((poste, i) => {
		const x = (i - 1) * paso(m);
		l.region(`poste.${poste}`, x, -alto / 2, 8, alto, { tono: 'tinta' });
		// La letra se puede tocar para elegir el poste al mover a mano.
		l.casilla(poste, x, 32, { w: 40, h: 30, texto: poste });
		m.postes[poste].forEach((disco, k) => {
			l.nodo(disco.id, x, -(k + 0.5) * DISCO - 1, { forma: 'caja', w: anchoDisco(disco.v), h: 25, texto: disco.v, tono: TONOS[disco.v - 1] });
		});
	});
	l.rotulo('movimientos', 0, 68, `Movimientos: ${m.jugadas}. Mínimo posible para ${cuantos(m.discos)}: ${m.minimo}`);
}

// ---- La pila --------------------------------------------------------------------------

function dibujarEncargos(l, m, x, suelo) {
	dibujarPila(l, m.marcos, { x, suelo, w: W, h: H, alto: m.discos, contenido: (marco, cx, cy) => dibujarEncargo(l, marco, cx - W / 2 + 6, cy) });
}

/** Arriba, el encargo; debajo, sus partes, si ya se sabe cuáles son: las hechas, la que toca y las que faltan. */
function dibujarEncargo(l, marco, x, y) {
	const { id } = marco;
	escribir(l, `${id}.nombre`, x + 4, y - 15, encargoDe(marco), 'inicio');
	if (marco.fase === null) {
		l.nodo(`${id}.partes`, x + PARTE * 1.5, y + 11, { forma: 'caja', w: 3 * PARTE - 5, h: 24, texto: '?', tono: 'tenue' });
		return;
	}
	const partes = partesDe(marco);
	const ancho = partes.length === 2 ? PARTE * 1.5 : PARTE;
	partes.forEach(([texto, fase], i) => {
		const cx = x + ancho * (i + 0.5);
		const hecha = fase < marco.fase;
		l.nodo(`${id}.parte${i}`, cx, y + 11, { forma: 'caja', w: ancho - 5, h: 24, texto: hecha ? `✓ ${texto}` : texto, tono: hecha ? 'vacio' : fase === marco.fase ? 'a' : 'tenue' });
	});
}

/** Las partes de un encargo, con el momento en que toca cada una. */
function partesDe({ tipo, n, a, por }) {
	const mover = [`disco ${n} a ${a}`, 1];
	if (n === 1) {
		return [mover];
	}
	if (tipo === 'disco') {
		return [[n === 2 ? `disco 1 a ${por}` : `los pequeños a ${por}`, 0], mover];
	}
	return [[`${cuantos(n - 1)} a ${por}`, 0], mover, [`${cuantos(n - 1)} a ${a}`, 2]];
}
