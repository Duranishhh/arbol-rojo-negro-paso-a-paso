// Los índices arriba y las entradas abajo. Cada casilla de los índices dice en
// qué entrada está su clave, y una flecha lleva hasta ella.
//
// En el móvil, dieciséis casillas seguidas no se leerían: la primera mitad de los
// índices va encima de las entradas, y la segunda, debajo.

import { anchoNodo } from '../../../vista/medidas.js';
import { LAPIDA } from './modelo-compacto.js';

const INDICE = { h: 44 };
const ENTRADA = { h: 42 };
const VALOR = { h: 30 };
/** Del borde izquierdo de cada arreglo al final de su nombre. */
const NOMBRE = 16;

/** Con la tabla de 16 casillas se estrechan un poco, para que quepa sin encoger las letras. */
function medidas(casillas, estrecho) {
	if (casillas === 8) {
		return { indice: 52, entrada: 62, porFila: 8, y: 178 };
	}
	return estrecho ? { indice: 52, entrada: 50, porFila: 8, y: 150, yDebajo: 350 } : { indice: 44, entrada: 58, porFila: 16, y: 178 };
}

export function dibujarCompacto(l, m) {
	const medida = medidas(m.m, l.estrecho);
	const xEntrada = p => (p - (m.capacidad - 1) / 2) * medida.entrada;
	const sitios = m.indices.map((_, i) => sitioDelIndice(i, medida));
	for (const { x, y } of sitios.filter(s => s.columna === 0)) {
		l.rotulo(`nombre:indices${y}`, x - medida.indice / 2 - NOMBRE, y, 'Índices', { clase: 'titulo', ancla: 'fin' });
	}
	l.rotulo('nombre:entradas', xEntrada(-0.5) - NOMBRE, medida.y + VALOR.h / 2, 'Entradas', { clase: 'titulo', ancla: 'fin' });
	for (let p = 0; p < m.capacidad; p++) {
		dibujarEntrada(l, m, p, xEntrada(p), medida);
	}
	sitios.forEach((sitio, i) => dibujarIndice(l, m, i, sitio, medida));
	if (m.viaje) {
		dibujarViaje(l, m, sitios[m.viaje.i], medida);
	}
	// Con índices debajo, el puntero taparía sus flechas: basta con la marca de la entrada.
	l.puntero('actual', m.lectura === null || medida.yDebajo ? null : `v[${m.lectura}]`);
}

/** Dónde va una casilla de los índices. fuera: hacia dónde quedan su número y la clave que se busca. */
function sitioDelIndice(i, { indice, porFila, yDebajo }) {
	const columna = i % porFila;
	const debajo = i >= porFila;
	return { columna, x: (columna - (porFila - 1) / 2) * indice, y: debajo ? yDebajo : 0, fuera: debajo ? 1 : -1 };
}

const lados = (k, n) => (k === 0 ? 'izq' : k === n - 1 ? 'der' : 'ninguno');

function dibujarIndice(l, m, i, { x, y, columna, fuera }, medida) {
	const posicion = m.indices[i];
	const tono = posicion === null ? 'vacio' : posicion === LAPIDA ? 'borrada' : 'normal';
	const senala = Number.isInteger(posicion);
	l.casilla(`t[${i}]`, x, y, { ...INDICE, w: medida.indice, lados: lados(columna, medida.porFila), tono, texto: senala ? posicion : undefined });
	l.rotulo(`numero${i}`, x, y + 33 * fuera, i, { clase: 'mono' });
	if (posicion === LAPIDA) {
		l.rotulo(`lapida${i}`, x, y - (INDICE.h / 2 + 12) * fuera, 'lápida');
	}
	if (senala && fuera < 0) {
		l.arista(`t[${i}].va`, `t[${i}]`, `e[${posicion}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
	else if (senala) {
		// La flecha se para antes del número de la entrada.
		l.arista(`t[${i}].va`, `t[${i}]`, `v[${posicion}]`, { puerto: 'arriba', puertoFin: { lado: 'abajo', dy: 22 } });
	}
}

/** Clave arriba y valor debajo. Un hueco se ve rayado en las dos casillas. */
function dibujarEntrada(l, m, p, x, { entrada: w, y }) {
	const entrada = m.guardadas[p];
	const tono = entrada ? 'normal' : entrada === null ? 'borrada' : 'vacio';
	const abajo = y + (ENTRADA.h + VALOR.h) / 2;
	l.casilla(`e[${p}]`, x, y, { ...ENTRADA, w, lados: 'ninguno', tono });
	l.casilla(`v[${p}]`, x, abajo, { ...VALOR, w, lados: 'ninguno', tono, indice: p });
	if (entrada) {
		l.valor(entrada, x, y, { w: w - 12, h: ENTRADA.h - 10, exacto: true });
		l.valor(entrada.valor, x, abajo, { w: w - 6, h: VALOR.h - 8, exacto: true });
	}
}

/** La clave, junto a la casilla que se está mirando. Empieza con su cuenta. */
function dibujarViaje(l, m, { x: destino, y, fuera }, { indice, porFila }) {
	const { dato, natural, i } = m.viaje;
	const texto = i === natural ? `${dato.v} ÷ ${m.m} = ${Math.floor(dato.v / m.m)}, resto ${natural}` : dato.v;
	const tope = indice * porFila / 2 - anchoNodo(texto) / 2;
	const x = Math.max(-tope, Math.min(tope, destino));
	const [cerca, lejos] = fuera < 0 ? ['abajo', 'arriba'] : ['arriba', 'abajo'];
	l.nodo(dato.id, x, y + 88 * fuera, { texto, forma: 'caja', h: 34 });
	l.arista('viaje', dato.id, `t[${i}]`, { puerto: { lado: cerca, dx: destino - x }, puertoFin: { lado: lejos, dy: 24 * fuera } });
}
