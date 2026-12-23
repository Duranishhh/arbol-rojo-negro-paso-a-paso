// La tabla en el centro, con los pasos de cada clave encima. La clave que viaja va
// más arriba, también con sus pasos, para que los dos números queden enfrentados.

import { medir } from '../../../vista/medidas.js';

/** En pantallas estrechas las casillas se juntan para que todo se vea más grande. */
const anchoCelda = l => (l.estrecho ? 46 : 54);
const PASOS = -46;
const VIAJERA = { pasos: -92, clave: -126, papel: -160 };
const TRAMO = 62;
const CUENTA = 108;
/** Cuanto más lejos de casa, otro color. */
const TONOS = ['tenue', 'a', 'b', 'c'];

export function dibujar(l, m) {
	const x = i => (i - (m.m - 1) / 2) * anchoCelda(l);
	dibujarTabla(l, m.casillas, x);
	if (m.lineal) {
		l.grupo('lineal', 'Las mismas claves, con sondeo lineal', g => dibujarTabla(g, m.lineal, x), { alinear: 'inicio' });
		return;
	}
	l.reserva('sitio', 0, 0, m.m * anchoCelda(l), 2 * -VIAJERA.papel);
	if (m.hueco !== null) {
		l.puntero('hueco', `t[${m.hueco}]`);
	}
	if (m.viaje) {
		dibujarViaje(l, m, x);
	}
	dibujarPendientes(l, m);
}

function dibujarTabla(l, casillas, x) {
	l.fila('t', casillas, { w: anchoCelda(l), h: 50 });
	const izquierda = x(0) - anchoCelda(l) / 2 - 8;
	l.rotulo('nombre1', izquierda, PASOS - 8, 'pasos', { ancla: 'fin' });
	l.rotulo('nombre2', izquierda, PASOS + 8, 'a casa', { ancla: 'fin' });
	casillas.forEach((dato, i) => {
		if (dato) {
			dibujarPasos(l, dato, x(i), PASOS);
		}
	});
}

/** El número va con la clave: cuando ella cambia de casilla, viaja con ella. */
function dibujarPasos(l, dato, cx, cy) {
	l.nodo(`${dato.id}.pasos`, cx, cy, { texto: String(dato.pasos), forma: 'caja', w: 32, h: 26, tono: TONOS[Math.min(dato.pasos, TONOS.length - 1)] });
}

function dibujarViaje(l, m, x) {
	const { dato, papel, i, fase } = m.viaje;
	if (!m.casillas.includes(dato)) {
		l.rotulo('papel', x(i), VIAJERA.papel, papel);
		l.valor(dato, x(i), VIAJERA.clave, { w: anchoCelda(l) - 8, h: 34, tono: 'neutro' });
		dibujarPasos(l, dato, x(i), VIAJERA.pasos);
	}
	if (fase === 'natural') {
		dibujarCuenta(l, m, dato);
	}
	else {
		dibujarDistancia(l, m, x);
	}
}

/** Un corchete desde la casa de la clave hasta donde está. Si da la vuelta a la tabla, son dos. */
function dibujarDistancia(l, m, x) {
	const { dato, papel, i } = m.viaje;
	const casa = m.casaDe(dato);
	if (dato.pasos === 0) {
		l.rotulo('distancia', x(i), TRAMO, `casa de ${dato.v}`);
		return;
	}
	// Mientras se busca no se sabe si la clave está: solo dónde estaría.
	const verbo = papel === 'busca sitio' || m.casillas[i]?.v === dato.v ? 'está' : 'aquí estaría';
	const texto = `${dato.v} ${verbo} a ${dato.pasos} de su casa, la ${casa}`;
	const corchete = (id, a, b, nombre) => l.tramo(id, a, b, TRAMO, nombre, { lado: 'abajo' });
	if (casa < i) {
		corchete('distancia', x(casa), x(i), texto);
		return;
	}
	const borde = x(m.m - 1) + anchoCelda(l) / 2;
	corchete('distancia2', x(casa), borde, '');
	corchete('distancia', -borde, x(i), texto);
}

function dibujarPendientes(l, m) {
	const puesto = k => (k - (m.pendientes.length - 1) / 2) * anchoCelda(l);
	const quedan = m.pendientes.flatMap((dato, k) => (dato ? [{ dato, cx: puesto(k) }] : []));
	quedan.forEach(({ dato, cx }) => l.valor(dato, cx, VIAJERA.clave, { w: anchoCelda(l) - 8, h: 34, tono: 'neutro' }));
	if (quedan.length > 0) {
		l.rotulo('espera', (quedan[0].cx + quedan.at(-1).cx) / 2, VIAJERA.papel, quedan.length === 1 ? 'espera' : 'esperan turno');
	}
}

// ---- La cuenta -----------------------------------------------------------------

/** «24 = 3 × 8 + 0», con una flecha del resto a su casilla. */
function dibujarCuenta(l, m, dato) {
	const casa = m.casaDe(dato);
	const partes = [
		['clave', dato.v, 'clave'], '=', ['veces', Math.floor(dato.v / m.m), 'veces'], '×', ['tamano', m.m, 'casillas'], '+', ['resto', casa, 'resto']
	];
	const ancho = p => (typeof p === 'string' ? 26 : Math.max(52, Math.ceil(medir(String(p[1]))) + 22));
	let izquierda = -partes.reduce((s, p) => s + ancho(p), 0) / 2;
	partes.forEach((p, k) => {
		const cx = izquierda + ancho(p) / 2;
		izquierda += ancho(p);
		if (typeof p === 'string') {
			l.rotulo(`signo${k}`, cx, CUENTA, p, { clase: 'dato' });
			return;
		}
		const [id, numero, nombre] = p;
		l.nodo(id, cx, CUENTA, { texto: String(numero), forma: 'caja', w: ancho(p), h: 38 });
		l.rotulo(`${id}.nombre`, cx, CUENTA + 34, nombre);
	});
	l.arista('destino', 'resto', `t[${casa}]`, { puerto: 'arriba', puertoFin: { lado: 'abajo', dy: 22 } });
}
