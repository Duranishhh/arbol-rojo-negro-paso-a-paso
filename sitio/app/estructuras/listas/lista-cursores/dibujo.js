// Lo mismo dos veces: la tabla, que es lo que hay de verdad en la memoria, y las
// dos listas que salen al seguir los números. Una casilla tiene el mismo id en
// los dos sitios, así que se señala a la vez en ambos.

import { NADIE } from './modelo.js';

export function dibujarAmbas(l, m) {
	l.grupo('tabla', 'El arreglo', g => dibujarTabla(g, m));
	l.grupo('listas', 'Siguiendo los números', g => dibujarListas(g, m), { donde: l.estrecho ? 'abajo' : 'derecha', separacion: l.estrecho ? 40 : 56, alinear: 'inicio' });
}

export function dibujarSoloTabla(l, m) {
	l.grupo('tabla', null, g => dibujarTabla(g, m));
}

// ---- El arreglo -----------------------------------------------------------------

const ANCHO = 58;
const ALTO = 36;
const Y_PUNTEROS = -72;
// Lo que ocupan, a la izquierda de la tabla, los números de las casillas.
const MARGEN_NUMERO = 26;

function dibujarTabla(l, m) {
	l.rotulo('titulo:dato', -ANCHO / 2, -ALTO / 2 - 12, 'dato');
	l.rotulo('titulo:sig', ANCHO / 2, -ALTO / 2 - 12, 'siguiente');
	m.casillas.forEach(c => {
		const y = c.n * ALTO;
		l.casilla(c.id, -ANCHO / 2, y, { w: ANCHO, h: ALTO, indice: c.n, ladoIndice: 'izq', lados: 'ninguno', tono: c.v === null ? 'vacio' : 'normal', texto: c.v });
		dibujarNumero(l, `${c.id}.sig`, c.sig, ANCHO / 2, y, { w: ANCHO, h: ALTO, lados: 'ninguno' });
	});
	[['libre', -ANCHO - MARGEN_NUMERO + 25], ['cabeza', ANCHO - 25]].forEach(([nombre, x]) => {
		dibujarNumero(l, nombre, m[nombre], x, Y_PUNTEROS, { w: 50, h: 32 });
		l.rotulo(`nombre:${nombre}`, x, Y_PUNTEROS - 28, nombre, { clase: 'fuerte' });
	});
	dibujarSaltos(l, m);
}

/** Los números de casilla van sobre azul, para no confundirlos con los datos. */
function dibujarNumero(l, id, numero, x, y, opciones) {
	l.casilla(id, x, y, { ...opciones, texto: numero, tono: numero === NADIE ? 'normal' : 'a' });
}

/** Los saltos entre libres van por la izquierda; los de la lista, por la derecha. */
function dibujarSaltos(l, m) {
	const libres = m.libres;
	const saltar = (id, y, destino) => {
		if (destino) {
			(libres.includes(destino) ? saltarPorLaIzquierda : saltarPorLaDerecha)(l, id, y, destino);
		}
	};
	// «cabeza» sale siempre por su lado: por el otro pasaría por encima de «libre».
	if (m.cabeza !== NADIE) {
		saltarPorLaDerecha(l, 'cabeza', Y_PUNTEROS, m.casillas[m.cabeza]);
	}
	saltar('libre', Y_PUNTEROS, m.casillas[m.libre]);
	m.casillas.forEach(c => saltar(`${c.id}.sig`, c.n * ALTO, m.casillas[c.sig]));
	// Los enlaces no cuentan para encuadrar: sin este sitio, los más largos se cortarían.
	const vuelo = altura(m.casillas.length);
	l.reserva('sitio:izq', -ANCHO - MARGEN_NUMERO - vuelo / 2, 0, vuelo, 10);
	l.reserva('sitio:der', ANCHO + vuelo / 2, 0, vuelo, 10);
}

/** Cuánto se aparta de la tabla un salto, según las filas que pasa por encima. */
const altura = filas => 12 + 8 * filas;

function saltarPorLaDerecha(l, id, y, destino) {
	const bajada = destino.n * ALTO - y;
	const sentido = Math.sign(bajada);
	l.arista(`salto:${id}`, id, `${destino.id}.sig`, {
		ruta: 'arco', curva: -altura(Math.abs(bajada) / ALTO) / bajada, estado: l.estados.get(id),
		// Sale y llega algo separado del centro, para no pisar al salto que sigue.
		puerto: { lado: 'der', dy: 6 * sentido }, puertoFin: { lado: 'der', dy: -6 * sentido }
	});
}

function saltarPorLaIzquierda(l, id, y, destino) {
	const bajada = destino.n * ALTO - y;
	const sentido = Math.sign(bajada);
	const casilla = id.endsWith('.sig');
	const dx = -MARGEN_NUMERO + 2;
	l.arista(`salto:${id}`, casilla ? id.slice(0, -4) : id, destino.id, {
		ruta: 'arco', curva: altura(Math.abs(bajada) / ALTO) / bajada, tono: 'tenue', estado: l.estados.get(id),
		puerto: { lado: 'izq', dx: casilla ? dx : 0, dy: 6 * sentido }, puertoFin: { lado: 'izq', dx, dy: -6 * sentido }
	});
}

// ---- Las dos listas ---------------------------------------------------------------

const PASO = 104;
const CARRIL = { datos: 0, enMano: 78, libres: 156 };

function dibujarListas(l, m) {
	const puestos = repartir(m);
	for (const [c, { x, y }] of puestos) {
		l.ficha(c.id, x, y, {
			campos: [{ nombre: 'dato', texto: c.v ?? '', w: c.v === null ? 44 : undefined }, { nombre: 'sig', enlace: true, nulo: c.sig === NADIE, w: 26 }],
			h: 38, tono: c.v === null ? 'vacio' : 'normal', insignia: c.n
		});
	}
	for (const [c, origen] of puestos) {
		const destino = puestos.get(m.casillas[c.sig]);
		if (destino) {
			const puertoFin = origen.y === destino.y ? 'izq' : origen.y < destino.y ? 'arriba' : 'abajo';
			l.arista(`${c.id}.sig`, c.id, m.casillas[c.sig].id, { puerto: 'sig', puertoFin });
		}
	}
	// Los dos carriles guardan su sitio aunque al vaciar todo pase un momento al de abajo.
	l.reserva('sitio:datos', 0, CARRIL.datos, 10, 38);
	l.reserva('sitio:libres', 0, CARRIL.libres, 10, 38);
	entrar(l, 'cabeza', m.datos[0], CARRIL.datos);
	entrar(l, 'libre', m.libres[0], CARRIL.libres);
	l.puntero('anterior', m.anterior?.id);
	l.puntero('actual', m.actual?.id);
}

/** Cada lista en su carril y, entre los dos, la casilla que está pasando de una a otra. */
function repartir(m) {
	const libres = m.libres;
	const puestos = new Map();
	const colocar = (c, i, carril) => puestos.set(c, { x: i * PASO, y: CARRIL[carril] });
	m.datos.filter(c => !libres.includes(c)).forEach((c, i) => colocar(c, i, 'datos'));
	libres.forEach((c, i) => colocar(c, i, 'libres'));
	if (m.enMano) {
		colocar(m.enMano.c, m.enMano.hueco - 0.5, 'enMano');
	}
	return puestos;
}

function entrar(l, nombre, primera, y) {
	if (!primera) {
		l.nulo(`nada:${nombre}`, -30, y, { texto: NADIE });
	}
	l.puntero(nombre, primera ? primera.id : `nada:${nombre}`, { fijo: true, lado: 'izq' });
}
