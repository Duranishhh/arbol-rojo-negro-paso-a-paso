// La tabla en el centro. Encima, un arco por cada intento y la cuenta de la que
// sale; debajo, la clave que busca sitio, que se mueve de casilla en casilla.

import { medir } from '../../../vista/medidas.js';
import { esClave } from './modelo.js';

const CELDA = 48;
const ARRIBA = -CELDA / 2;
const CUENTA = -148;
const DEBAJO = 86;
/** Con más alturas, los números de los arcos se taparían. */
const PISOS_CON_TEXTO = 4;

export function dibujar(l, m, ajustes) {
	const x = i => (i - (m.m - 1) / 2) * CELDA;
	const cerrandoHueco = Number.isInteger(m.hueco);
	dibujarTabla(l, m, x, ajustes.naturales || cerrandoHueco);
	if (cerrandoHueco) {
		l.rotulo('naturales', x(0) + ARRIBA, ARRIBA - 18, 'En pequeño, la casilla natural de cada clave', { ancla: 'inicio' });
		l.puntero('hueco', `t[${m.hueco}]`);
	}
	if (m.viaje) {
		dibujarArcos(l, m);
		dibujarCuenta(l, m);
		dibujarClave(l, m, x);
	}
	if (m.racimo) {
		dibujarRacimo(l, m, x);
	}
	dibujarPendientes(l, m);
}

function dibujarTabla(l, m, x, conNaturales) {
	m.casillas.forEach((que, i) => {
		const lados = i === 0 ? 'izq' : i === m.m - 1 ? 'der' : 'ninguno';
		const tono = que?.lapida ? 'borrada' : que ? 'normal' : 'vacio';
		l.casilla(`t[${i}]`, x(i), 0, { w: CELDA, h: CELDA, indice: i, lados, tono });
		if (que?.lapida) {
			l.rotulo(`lapida${i}`, x(i), 53, 'lápida');
		}
	});
	m.casillas.forEach((que, i) => {
		if (esClave(que)) {
			l.valor(que, x(i), 0, { w: CELDA - 10, h: CELDA - 10, insignia: conNaturales ? m.naturalDe(que.v) : undefined });
		}
	});
}

/**
 * Un arco por intento, con lo que se avanza en él. En el cuadrático salen todos de
 * la casilla natural, que es desde donde se cuenta.
 */
function dibujarArcos(l, m) {
	const { paradas, dato, papel } = m.viaje;
	const desdeLaNatural = m.nombre === 'cuadratica';
	const arcos = paradas.slice(1).map((a, k) => {
		const t = k + 1;
		const anterior = desdeLaNatural ? 0 : k;
		return { t, de: paradas[anterior], a, avance: m.avance(dato.v, t) - m.avance(dato.v, anterior), ultimo: t === paradas.length - 1 };
	});
	const pisos = repartirEnPisos(arcos);
	for (const { t, de, a, avance, piso, ultimo } of arcos) {
		const margen = desdeLaNatural ? 0 : Math.sign(a - de) * 7;
		l.arista(`arco${t}`, `t[${de}]`, `t[${a}]`, {
			ruta: 'sobre', desvio: piso * Math.min(23, 62 / (pisos - 1 || 1)), puerto: { lado: 'arriba', dx: margen }, puertoFin: { lado: 'arriba', dx: -margen },
			peso: pisos <= PISOS_CON_TEXTO || ultimo ? `+${avance}` : undefined, estado: papel && ultimo ? 'activo' : undefined
		});
	}
}

/** Los arcos que se cruzarían van a distinta altura, el más largo por encima. Devuelve cuántas hacen falta. */
function repartirEnPisos(arcos) {
	const pisos = [];
	const largo = arco => Math.abs(arco.a - arco.de);
	for (const arco of [...arcos].sort((x, y) => largo(x) - largo(y) || x.t - y.t)) {
		const [desde, hasta] = [Math.min(arco.de, arco.a), Math.max(arco.de, arco.a)];
		const cabe = piso => piso.every(([d, h]) => hasta <= d || desde >= h);
		arco.piso = pisos.findIndex(cabe);
		if (arco.piso < 0) {
			arco.piso = pisos.push([]) - 1;
		}
		pisos[arco.piso].push([desde, hasta]);
	}
	return pisos.length;
}

/** La clave en curso, debajo de la casilla que está mirando. Si venía en una cola, se queda en su puesto. */
function dibujarClave(l, m, x) {
	const { dato, papel, paradas, natural } = m.viaje;
	if (!papel || m.casillas.includes(dato)) {
		return;
	}
	if (m.pendientes.length > 0) {
		const puesto = m.pendientes.filter(p => p === null).length - 1;
		l.valor(dato, xEnCola(m, puesto), DEBAJO + 4, { w: CELDA - 6, h: 32, tono: 'neutro' });
		return;
	}
	const cx = x(paradas.at(-1) ?? natural);
	l.casilla('viajera', cx, DEBAJO, { w: CELDA, h: 38 });
	l.valor(dato, cx, DEBAJO, { w: CELDA - 8, h: 30 });
	l.rotulo('papel', cx, DEBAJO + 32, paradas.length > 1 ? `intento ${paradas.length}` : papel);
}

function dibujarRacimo(l, m, x) {
	const { desde, largo } = m.racimo;
	const fin = desde + largo - 1;
	const nombre = `racimo de ${largo}`;
	const corchete = (id, a, b, texto) => l.tramo(id, x(a) + ARRIBA + 3, x(b) - ARRIBA - 3, m.lapidas > 0 ? 70 : 54, texto, { lado: 'abajo' });
	if (fin < m.m) {
		corchete('racimo', desde, fin, nombre);
		return;
	}
	// Da la vuelta por el final de la tabla.
	corchete('racimo', desde, m.m - 1, nombre);
	corchete('racimo2', 0, fin % m.m, 'y sigue aquí');
}

const xEnCola = (m, puesto) => (puesto - (m.pendientes.length - 1) / 2) * CELDA;

function dibujarPendientes(l, m) {
	const quedan = m.pendientes.flatMap((dato, k) => (dato ? [{ dato, cx: xEnCola(m, k) }] : []));
	if (quedan.length === 0) {
		return;
	}
	quedan.forEach(({ dato, cx }) => l.valor(dato, cx, DEBAJO + 4, { w: CELDA - 6, h: 32, tono: 'a' }));
	l.rotulo('espera', (quedan[0].cx + quedan.at(-1).cx) / 2, DEBAJO + 34, 'esperan turno');
}

// ---- La cuenta -----------------------------------------------------------------

const caja = (id, texto, nombre) => ({ id, texto: String(texto), nombre });

function dibujarCuenta(l, m) {
	const { dato, natural, salto, fase, paradas } = m.viaje;
	const clave = dato.v;
	if (fase === 'natural') {
		renglon(l, [caja('clave', clave, 'clave'), '=', caja('veces', Math.floor(clave / m.m), 'veces'), '×', caja('tamano', m.m, 'casillas'), '+', caja('resto', natural, 'resto')]);
		if (paradas.length < 2) {
			l.arista('destino', 'resto', `t[${natural}]`, { puerto: 'abajo', puertoFin: { lado: 'arriba', dy: -4 } });
		}
	}
	if (fase === 'salto') {
		const menos = m.m - 1;
		renglon(l, [caja('clave', clave, 'clave'), '=', caja('veces', Math.floor(clave / menos), 'veces'), '×', caja('tamano', menos, 'casillas − 1'), '+', caja('resto', salto - 1, 'resto'), ' ', caja('salto', salto, 'salto: resto + 1')]);
	}
	if (fase === 'sondeo') {
		const t = paradas.length - 1;
		const avance = m.avance(clave, t);
		const suma = natural + avance;
		const como = { lineal: 'avance', cuadratica: `${t} × ${t}`, doble: `${t} × ${salto}` }[m.nombre];
		renglon(l, [
			caja('natural', natural, 'natural'), '+', caja('avance', avance, como), '=', caja('suma', suma, suma < m.m ? 'casilla' : 'suma'),
			...(suma < m.m ? [] : [' ', caja('resto', suma % m.m, `resto entre ${m.m}`)])
		]);
	}
}

/** Cajas con su nombre encima y signos entre ellas, centradas. */
function renglon(l, partes) {
	const ancho = p => (typeof p === 'string' ? 26 : Math.max(52, Math.ceil(medir(p.texto)) + 22));
	let x = -partes.reduce((s, p) => s + ancho(p), 0) / 2;
	partes.forEach((p, k) => {
		const w = ancho(p);
		const cx = x + w / 2;
		x += w;
		if (typeof p === 'string') {
			l.rotulo(`signo${k}`, cx, CUENTA, p, { clase: 'dato' });
			return;
		}
		l.nodo(p.id, cx, CUENTA, { texto: p.texto, forma: 'caja', w, h: 38 });
		l.rotulo(`${p.id}.nombre`, cx, CUENTA - 36, p.nombre);
	});
}
