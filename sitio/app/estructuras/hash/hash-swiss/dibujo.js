// Cada grupo es un bloque: arriba las marcas, que se comparan todas a la vez, y
// debajo las casillas con sus claves. A un lado, el hash de la clave partido en dos.

import { LAPIDA } from './modelo.js';

const ANCHO = 52;
const ALTO_BLOQUE = 150;
const CALLE = 34;
/** Claves por renglón en las colas de abajo: más si la tabla es ancha. */
const EN_COLA = 10;
const EN_COLA_ANCHA = 14;

export function dibujar(l, m) {
	const plano = colocar(l, m);
	for (let g = 0; g < m.grupos; g++) {
		dibujarGrupo(l, m, g, plano.centro(g));
	}
	if (m.viaje) {
		dibujarCuenta(l, m.viaje, plano);
	}
	else {
		reservarCuenta(l, plano);
	}
	dibujarColas(l, m, plano);
}

/**
 * En pantallas anchas, dos filas de grupos. En estrechas, ocho casillas de ancho como mucho.
 * La cuenta va al lado, salvo en pantallas estrechas con pocas filas, donde cabe mejor encima.
 */
function colocar(l, m) {
	const columnas = l.estrecho ? 8 / m.porGrupo : m.grupos / 2;
	const filas = Math.ceil(m.grupos / columnas);
	const bloque = m.porGrupo * ANCHO + CALLE;
	const ancho = columnas * bloque - CALLE;
	const centro = g => ({
		x: (g % columnas - (columnas - 1) / 2) * bloque,
		y: (Math.floor(g / columnas) - (filas - 1) / 2) * ALTO_BLOQUE
	});
	return { centro, ancho, alto: filas * ALTO_BLOQUE, alLado: !l.estrecho || filas > 2 };
}

function dibujarGrupo(l, m, g, { x, y }) {
	const ancho = m.porGrupo * ANCHO;
	const mirados = m.viaje?.grupos ?? [];
	const actual = mirados.at(-1) === g;
	const estado = actual ? 'activo' : mirados.includes(g) ? 'visitado' : undefined;
	l.region(`g[${g}]`, x, y + 6, ancho + 14, 124, { estado });
	l.rotulo(`nombre${g}`, x - ancho / 2, y - 67, `Grupo ${g}`, { clase: 'titulo', ancla: 'inicio' });
	m.casillasDe(g).forEach((i, k) => {
		const cx = x + (k - (m.porGrupo - 1) / 2) * ANCHO;
		dibujarMarca(l, m, i, cx, y - 14);
		l.casilla(`t[${i}]`, cx, y + 22, { w: ANCHO, h: 42, indice: i, tono: m.casillas[i] ? 'normal' : 'vacio' });
		if (m.casillas[i]) {
			l.valor(m.casillas[i], cx, y + 22, { w: ANCHO - 10, h: 32 });
		}
		if (actual && m.viaje.coinciden) {
			const coincide = m.viaje.coinciden.includes(i);
			l.rotulo(`igual${i}`, cx, y - 41, coincide ? 'sí' : 'no', { clase: coincide ? 'fuerte' : 'nota' });
		}
	});
	if (actual && m.viaje.coinciden) {
		l.rotulo('pregunta', x + ancho / 2, y - 67, `¿huella ${m.viaje.huella}?`, { ancla: 'fin' });
	}
}

function dibujarMarca(l, m, i, x, y) {
	const marca = m.marcas[i];
	const esHuella = marca !== null && marca !== LAPIDA;
	l.casilla(`c[${i}]`, x, y, { w: ANCHO, h: 30, tono: esHuella ? 'b' : marca === LAPIDA ? 'borrada' : 'vacio', texto: esHuella ? marca : undefined });
	if (!esHuella) {
		l.rotulo(`sin${i}`, x, y, marca === LAPIDA ? 'lápida' : 'vacía');
	}
}

// ---- La cuenta -------------------------------------------------------------------

/** Sitio de cada parte: de arriba abajo si va al lado de la tabla, en renglón si va encima. */
function sitios({ ancho, alto, alLado }) {
	if (alLado) {
		const x = -ancho / 2 - 150;
		return { clave: [x, -98], alta: [x - 52, -8], huella: [x + 32, -8], grupo: [x - 52, 82], marca: [x + 32, 82] };
	}
	const y = -alto / 2 - 58;
	return { clave: [-186, y], alta: [-98, y], huella: [-14, y], grupo: [98, y], marca: [178, y] };
}

function reservarCuenta(l, plano) {
	if (plano.alLado) {
		l.reserva('sitio', -plano.ancho / 2 - 150, 0, 190, 240);
	}
	else {
		l.reserva('sitio', 0, -plano.alto / 2 - 54, 420, 90);
	}
}

function dibujarCuenta(l, viaje, plano) {
	const s = sitios(plano);
	const yaGuardada = l.piezas.has(viaje.dato.id);
	l.casilla('clave', ...s.clave, { w: 60, h: 40, texto: yaGuardada ? viaje.clave : undefined });
	if (!yaGuardada) {
		l.valor(viaje.dato, ...s.clave, { w: 48, h: 30 });
	}
	l.rotulo('claveNombre', s.clave[0], s.clave[1] - 32, 'clave');
	const binario = viaje.hash.toString(2).padStart(10, '0');
	l.casilla('alta', ...s.alta, { w: 54, h: 34, tono: 'a', texto: binario.slice(0, 3) });
	l.casilla('huella', ...s.huella, { w: 102, h: 34, tono: 'b', texto: binario.slice(3) });
	l.rotulo('hashNombre', (s.alta[0] + s.huella[0]) / 2, s.alta[1] - 30, `hash: ${viaje.hash}`);
	l.rotulo('altaVale', s.alta[0], s.alta[1] + 30, `vale ${viaje.alta}`);
	l.rotulo('huellaVale', s.huella[0], s.huella[1] + 30, `vale ${viaje.huella}`);
	if (viaje.natural !== null) {
		l.casilla('natural', ...s.grupo, { w: 54, h: 34, tono: 'a', texto: viaje.natural });
		l.rotulo('naturalNombre', s.grupo[0], s.grupo[1] - 29, 'grupo');
	}
	l.casilla('marca', ...s.marca, { w: 54, h: 34, tono: 'b', texto: viaje.huella });
	l.rotulo('marcaNombre', s.marca[0], s.marca[1] - 29, 'huella');
}

// ---- Las que esperan --------------------------------------------------------------

function dibujarColas(l, m, plano) {
	const porFila = plano.ancho > EN_COLA_ANCHA * ANCHO ? EN_COLA_ANCHA : EN_COLA;
	let y = plano.alto / 2 + 22;
	for (const [nombre, cola] of [['cambian de tabla', m.mudanza], ['esperan turno', m.pendientes]]) {
		if (!cola.some(Boolean)) {
			continue;
		}
		const columnas = Math.min(porFila, cola.length);
		l.rotulo(nombre, 0, y - 6, nombre);
		cola.forEach((dato, k) => {
			if (dato) {
				l.valor(dato, (k % porFila - (columnas - 1) / 2) * ANCHO, y + 24 + Math.floor(k / porFila) * 38, { w: ANCHO - 8, h: 30, tono: 'neutro' });
			}
		});
		y += 24 + Math.ceil(cola.length / porFila) * 38 + 16;
	}
}
