// El anillo, con las marcas por dentro y las claves por fuera. Al lado, lo que
// guarda cada servidor. Un color por servidor: el tramo tiene el del dueño, y la
// clave, el de quien la guarda ahora mismo.

import { NOMBRES, POSICIONES } from './modelo.js';

const TONOS = ['a', 'b', 'c', 'd', 'rojo'];
const BANDA = { dentro: 118, fuera: 141 };
const RADIO_MARCAS = 92;
const RADIO_CLAVES = 174;
const MARCA = 27;
const CLAVE = 31;
/** Media anchura del anillo con sus claves: así el encuadre no salta. */
const MEDIO = 192;

const COLUMNA_PORCION = 60;
const COLUMNA_CLAVES = 126;
const CLAVES_POR_FILA = 6;
const ANCHO_PANEL = COLUMNA_CLAVES + CLAVES_POR_FILA * (CLAVE + 3);

const tonoDe = nombre => TONOS[NOMBRES.indexOf(nombre)];
const grados = posicion => posicion * 360 / POSICIONES;

function punto(angulo, radio) {
	const radianes = (angulo - 90) * Math.PI / 180;
	return [radio * Math.cos(radianes), radio * Math.sin(radianes)];
}

/** En pantallas estrechas no caben las dos cosas: queda el anillo, y las cuentas van en su centro. */
export function dibujarSoloAnillo(l, m) {
	dibujarAnillo(l, m);
	if (m.comparacion) {
		dibujarCuentasDentro(l, m.comparacion);
	}
	else {
		dibujarCentro(l, m);
	}
}

export function dibujar(l, m) {
	dibujarAnillo(l, m);
	dibujarCentro(l, m);
	const colocacion = l.estrecho ? { donde: 'abajo', separacion: 22 } : { donde: 'derecha', separacion: 40, alinear: 'inicio' };
	l.grupo('panel', null, g => dibujarPanel(g, m), colocacion);
}

// ---- El anillo -------------------------------------------------------------------

function dibujarAnillo(l, m) {
	l.reserva('sitio', 0, 0, MEDIO * 2, MEDIO * 2);
	dibujarTramos(l, m);
	if (m.recorrido) {
		const { desde, hasta } = m.recorrido;
		l.sector('recorrido', 0, 0, 124, 135, grados(desde), grados(hasta < desde ? hasta + POSICIONES : hasta), { tono: 'tinta' });
	}
	dibujarMarcas(l, [...m.marcas, ...m.nuevas]);
	const claves = [...m.claves, ...m.llegan];
	dibujarClaves(l, claves);
	dibujarEscala(l, claves);
}

/** Cada marca manda sobre lo que hay desde la anterior hasta ella. */
function dibujarTramos(l, m) {
	if (m.marcas.length === 0) {
		l.sector('libre', 0, 0, BANDA.dentro, BANDA.fuera, 0, 360, { tono: 'vacio' });
	}
	m.marcas.forEach((marca, i) => {
		const anterior = m.marcas.at(i - 1).posicion;
		const desde = anterior < marca.posicion ? anterior : anterior - POSICIONES;
		l.sector(`t${marca.id}`, 0, 0, BANDA.dentro, BANDA.fuera, grados(desde), grados(marca.posicion), { tono: tonoDe(marca.servidor) });
	});
}

function dibujarMarcas(l, marcas) {
	const angulos = separar(marcas, MARCA + 1, RADIO_MARCAS);
	marcas.forEach((marca, i) => {
		const [x, y] = punto(angulos[i], RADIO_MARCAS);
		l.linea(`${marca.id}.raya`, ...punto(grados(marca.posicion), BANDA.fuera), ...punto(grados(marca.posicion), BANDA.dentro - 4), { tono: 'tinta' });
		l.linea(`${marca.id}.guia`, ...punto(grados(marca.posicion), BANDA.dentro - 4), x, y, { tono: 'tinta' });
		l.valor(marca, x, y, { w: MARCA, h: MARCA, exacto: true, forma: 'circulo', tono: tonoDe(marca.servidor) });
	});
}

function dibujarClaves(l, claves) {
	const angulos = separar(claves, CLAVE + 3, RADIO_CLAVES);
	claves.forEach((clave, i) => {
		const [x, y] = punto(angulos[i], RADIO_CLAVES);
		l.linea(`${clave.id}.guia`, ...punto(grados(clave.posicion), BANDA.fuera), x, y);
		dibujarClave(l, clave, x, y, { forma: 'circulo' });
	});
}

const dibujarClave = (l, clave, x, y, opciones) => l.valor(clave, x, y, { w: CLAVE, h: CLAVE, exacto: true, tono: clave.servidor ? tonoDe(clave.servidor) : 'neutro', ...opciones });

/**
 * Ángulos para que las etiquetas no se pisen: cada una en su posición, salvo que
 * tenga otra demasiado cerca; entonces se apartan las dos lo mismo.
 */
function separar(cosas, hueco, radio) {
	const minimo = hueco / radio * 180 / Math.PI;
	const orden = cosas.map((c, i) => ({ i, angulo: grados(c.posicion) })).sort((a, b) => a.angulo - b.angulo);
	for (let vuelta = 0; vuelta < 200; vuelta++) {
		orden.forEach((actual, k) => {
			const siguiente = orden[(k + 1) % orden.length];
			const distancia = siguiente.angulo - actual.angulo + (k === orden.length - 1 ? 360 : 0);
			if (orden.length > 1 && distancia < minimo) {
				actual.angulo -= (minimo - distancia) / 2;
				siguiente.angulo += (minimo - distancia) / 2;
			}
		});
	}
	const angulos = [];
	orden.forEach(({ i, angulo }) => { angulos[i] = angulo; });
	return angulos;
}

/** Los números 0, 25, 50 y 75, si no hay una clave justo al lado que los tape. */
function dibujarEscala(l, claves) {
	for (const posicion of [0, 25, 50, 75]) {
		const lejos = claves.every(c => {
			const distancia = Math.abs(c.posicion - posicion);
			return Math.min(distancia, POSICIONES - distancia) > 3;
		});
		if (lejos) {
			l.rotulo(`escala${posicion}`, ...punto(grados(posicion), 152), posicion);
		}
	}
}

function dibujarCentro(l, m) {
	if (m.calculo) {
		const { clave, producto, posicion } = m.calculo;
		l.rotulo('centro.cuenta', 0, -12, `${clave} × 37 = ${producto}`, { clase: 'titulo' });
		l.rotulo('centro.posicion', 0, 12, `posición ${posicion}`, { clase: 'titulo' });
		return;
	}
	l.rotulo('centro.giro', 0, -14, '↻', { clase: 'fuerte' });
	l.rotulo('centro.sentido', 0, 10, 'sentido horario', { clase: 'titulo' });
}

function dibujarCuentasDentro(l, { mudadas, resto, total }) {
	l.rotulo('centro.titulo', 0, -36, 'Se mudan', { clase: 'titulo' });
	l.rotulo('centro.anillo', 0, -10, `anillo: ${mudadas} de ${total}`, { clase: 'titulo' });
	l.rotulo('centro.resto', 0, 14, `resto: ${resto} de ${total}`, { clase: 'titulo' });
}

// ---- Los servidores --------------------------------------------------------------

function dibujarPanel(l, m) {
	l.reserva('ancho', ANCHO_PANEL / 2 - 20, 0, ANCHO_PANEL + 10, 20);
	l.rotulo('cab.servidor', -20, 0, 'Servidor', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('cab.porcion', COLUMNA_PORCION, 0, 'Cubre', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('cab.claves', COLUMNA_CLAVES, 0, 'Claves que guarda', { clase: 'titulo', ancla: 'inicio' });
	const duenos = m.duenos();
	let y = 38;
	for (const servidor of m.servidores) {
		const porcion = duenos.filter(d => d === servidor.v).length * 100 / POSICIONES;
		y += dibujarServidor(l, servidor, m.clavesDe(servidor.v), porcion, y);
	}
	if (m.servidores.length === 0) {
		l.rotulo('ninguno', -20, y, 'No hay ningún servidor', { clase: 'titulo', ancla: 'inicio' });
		y += 40;
	}
	if (m.comparacion) {
		dibujarComparacion(l, m.comparacion, y + 14);
	}
}

/** Dibuja la fila de un servidor y devuelve lo que ocupa. */
function dibujarServidor(l, servidor, claves, porcion, y) {
	l.nodo(servidor.id, 0, y, { texto: servidor.v, w: 34, h: 34, forma: 'caja', tono: tonoDe(servidor.v) });
	l.rotulo(`${servidor.id}.porcion`, COLUMNA_PORCION, y, `${porcion} %`, { clase: 'fuerte', ancla: 'inicio' });
	claves.forEach((clave, i) => {
		const x = COLUMNA_CLAVES + CLAVE / 2 + (i % CLAVES_POR_FILA) * (CLAVE + 3);
		dibujarClave(l, clave, x, y + Math.floor(i / CLAVES_POR_FILA) * (CLAVE + 3), { clave: `${clave.id}.copia` });
	});
	return 44 + Math.max(0, Math.ceil(claves.length / CLAVES_POR_FILA) - 1) * (CLAVE + 3);
}

function dibujarComparacion(l, { mudadas, resto, total }, y) {
	l.rotulo('cuentas', -20, y, 'Claves que cambian de servidor', { clase: 'titulo', ancla: 'inicio' });
	dibujarBarra(l, 'anillo', 'Con el anillo', mudadas, total, y + 28);
	dibujarBarra(l, 'resto', 'Con el resto', resto, total, y + 54);
}

function dibujarBarra(l, id, nombre, parte, total, y) {
	const largo = 130;
	const inicio = 104;
	l.rotulo(`${id}.nombre`, -20, y, nombre, { clase: 'fuerte', ancla: 'inicio' });
	l.region(`${id}.pista`, inicio + largo / 2, y, largo, 14);
	if (parte > 0) {
		l.region(`${id}.parte`, inicio + largo * parte / total / 2, y, largo * parte / total, 14, { tono: 'tinta' });
	}
	l.rotulo(`${id}.cuenta`, inicio + largo + 12, y, `${parte} de ${total}`, { clase: 'fuerte', ancla: 'inicio' });
}
