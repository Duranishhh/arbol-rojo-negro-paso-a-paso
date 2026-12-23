// Cada fila lleva, de arriba abajo: la clave en curso y el corchete de su
// vecindario, los saltos, las casillas, el mapa de cada una en pequeño y, justo
// debajo de las casillas de las que habla, el mapa que se está mirando.

import { mostrar } from '../../../nucleo/textos.js';

const CELDA = 52;
const PISO = 206;
const MANO = -114;
const CORCHETE = -65;
const FUERA = -82;
const MARCA = 10;
const MAPAS = 55;
const MAPA = 86;

export function dibujar(l, m, ajustes) {
	// Con el doble de casillas, dos filas: las que siguen a cada casilla quedan a su lado y no debajo.
	const sitio = {
		x: i => (i % m.base - (m.base - 1) / 2) * CELDA,
		y: i => Math.floor(i / m.base) * PISO
	};
	dibujarTabla(l, m, sitio, ajustes.naturales);
	if (m.mapaAbierto !== null) {
		dibujarMapa(l, m, sitio);
	}
	if (m.viaje) {
		dibujarViaje(l, m, sitio);
	}
	if (m.salto) {
		dibujarSalto(l, m, sitio);
	}
	dibujarFuera(l, m);
}

function dibujarTabla(l, m, { x, y }, conNaturales) {
	m.casillas.forEach((dato, i) => {
		const columna = i % m.base;
		const lados = columna === 0 ? 'izq' : columna === m.base - 1 ? 'der' : 'ninguno';
		l.casilla(`t[${i}]`, x(i), y(i), { w: CELDA, h: CELDA, indice: i, lados, tono: dato ? 'normal' : 'vacio' });
		m.mapas[i].forEach((puesta, b) => {
			l.casilla(`mini${i}.${b}`, x(i) + (b - (m.vecindario - 1) / 2) * MARCA, y(i) + MAPAS, { w: MARCA - 1, h: MARCA, lados: 'ninguno', tono: puesta ? 'tinta' : 'vacio' });
		});
	});
	for (let i = 0; i < m.m; i += m.base) {
		l.rotulo(`mapas${i}`, x(i) - CELDA / 2 - 10, y(i) + MAPAS, 'mapas', { ancla: 'fin' });
	}
	m.casillas.forEach((dato, i) => {
		if (dato) {
			l.valor(dato, x(i), y(i), { w: CELDA - 10, h: CELDA - 10, insignia: conNaturales ? m.naturalDe(dato.v) : undefined });
		}
	});
	if (m.hueco !== null) {
		l.rotulo('hueco', x(m.hueco), y(m.hueco), 'hueco');
	}
}

/** El mapa de una casilla, ampliado: cada marca queda debajo de la casilla que señala. */
function dibujarMapa(l, m, { x, y }) {
	const de = m.mapaAbierto;
	const vecinas = m.vecinas(de);
	vecinas.forEach((i, b) => {
		const puesta = m.mapas[de][b];
		l.casilla(`mapa[${i}]`, x(i), y(i) + MAPA, { w: CELDA - 4, h: 24, lados: 'ninguno', tono: puesta ? 'tinta' : 'vacio', texto: puesta ? 1 : 0 });
	});
	const pegadoAlFinal = de % m.base > m.base - 3;
	l.rotulo('mapa', x(de) + (pegadoAlFinal ? 1 : -1) * CELDA / 2, y(de) + MAPA + 24, `mapa de la ${de}`, { ancla: pegadoAlFinal ? 'fin' : 'inicio' });
}

/** La clave en curso, encima de su casilla natural, y el corchete de las casillas en las que puede vivir. */
function dibujarViaje(l, m, { x, y }) {
	const { dato, papel, natural, calculando } = m.viaje;
	const [cx, cy] = [x(natural), y(natural)];
	if (!m.casillas.includes(dato)) {
		const alaDerecha = natural % m.base < m.base / 2;
		const cuenta = `${mostrar(dato.v)} ÷ ${m.m} = ${Math.floor(dato.v / m.m)}, resto ${natural}`;
		l.casilla('mano', cx, cy + MANO, { w: CELDA, h: 36 });
		l.valor(dato, cx, cy + MANO, { w: CELDA - 8, h: 28 });
		l.rotulo('papel', cx + (alaDerecha ? 34 : -34), cy + MANO, calculando ? cuenta : papel, { clase: calculando ? 'dato' : 'nota', ancla: alaDerecha ? 'inicio' : 'fin' });
	}
	enTramos(m, m.vecinas(natural)).forEach(([desde, hasta], k) => {
		l.tramo(`vecindario${k}`, x(desde) - CELDA / 2 + 3, x(hasta) + CELDA / 2 - 3, y(desde) + CORCHETE, k === 0 ? `vecindario de la ${natural}` : 'y sigue aquí');
	});
}

/** Parte unas casillas seguidas donde se acaba la fila: [[desde, hasta], ...] */
function enTramos(m, casillas) {
	const tramos = [];
	for (const i of casillas) {
		const ultimo = tramos.at(-1);
		if (ultimo && i % m.base !== 0) {
			ultimo[1] = i;
		}
		else {
			tramos.push([i, i]);
		}
	}
	return tramos;
}

/** Un arco de una casilla a otra. Si entre las dos se acaba la fila, sale por un lado y entra por el otro. */
function dibujarSalto(l, m, { x, y }) {
	const { de, a, medida, imposible } = m.salto;
	const estado = imposible ? 'comparando' : 'activo';
	if (a > de && y(de) === y(a)) {
		l.arista('salto', `t[${de}]`, `t[${a}]`, { ruta: 'sobre', desvio: -10, peso: medida ? `+${m.distancia(de, a)}` : undefined, estado });
		return;
	}
	const borde = x(m.base - 1) + CELDA / 2 + 16;
	const arriba = -CELDA / 2;
	const techo = arriba - 20;
	quebrada(l, 'sale', [[x(de), y(de) + arriba], [x(de), y(de) + techo], [borde, y(de) + techo]], estado);
	quebrada(l, 'entra', [[-borde, y(a) + techo], [x(a), y(a) + techo], [x(a), y(a) + arriba]], estado);
}

/** Una línea por varios puntos, con la flecha al final. */
function quebrada(l, id, puntos, estado) {
	puntos.forEach(([px, py], k) => l.ancla(`${id}${k}`, px, py));
	puntos.slice(1).forEach((_, k) => l.arista(`${id}.${k}`, `${id}${k}`, `${id}${k + 1}`, { flecha: k === puntos.length - 2, estado }));
}

/** Las claves que esperan mientras se cambia de tabla. */
function dibujarFuera(l, m) {
	m.fuera.forEach((dato, k) => {
		l.valor(dato, (k - (m.fuera.length - 1) / 2) * CELDA, FUERA, { w: CELDA - 6, h: 32, tono: 'a' });
	});
	if (m.fuera.length > 0) {
		l.rotulo('fuera', 0, FUERA - 32, m.fuera.length === 1 ? 'espera fuera' : 'esperan fuera');
	}
}
