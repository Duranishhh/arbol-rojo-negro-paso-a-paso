// Cada casilla tiene dos partes: la clave y, encima, el número de la siguiente de
// su cadena. De ahí salen los enlaces, por arriba. Debajo quedan el puntero libre
// y la clave en curso, que se mueve de casilla en casilla.

import { mostrar } from '../../../nucleo/textos.js';

const CELDA = { w: 48, h: 46 };
const SIGUIENTE = { y: -36, h: 26 };
const TECHO = SIGUIENTE.y - SIGUIENTE.h / 2;
const SEPARACION = 22;
const MANO = 130;
/** Alturas a las que pueden ir los arcos: la primera y cuánto se suben, como mucho, todas las demás. */
const PISO = 24;
const ALTURA = 78;
const ZONAS = TECHO - PISO - ALTURA - 22;

export function dibujar(l, m, ajustes) {
	const x = i => (i - (m.total - 1) / 2) * CELDA.w + (m.conSotano && i >= m.principal ? SEPARACION : 0);
	dibujarTabla(l, m, x, ajustes.naturales);
	dibujarEnlaces(l, m);
	if (m.conSotano) {
		dibujarZonas(l, m, x);
	}
	if (m.libre >= 0) {
		l.puntero('libre', `t[${m.libre}]`, { fijo: true, lado: 'abajo' });
	}
	if (m.viaje) {
		dibujarClave(l, m, x);
	}
	dibujarFuera(l, m);
}

function dibujarTabla(l, m, x, conNaturales) {
	const nombres = x(0) - CELDA.w / 2 - 10;
	l.rotulo('nombre.sig', nombres, SIGUIENTE.y, 'siguiente', { ancla: 'fin' });
	l.rotulo('nombre.clave', nombres, 0, 'clave', { ancla: 'fin' });
	m.casillas.forEach(({ clave, sig }, i) => {
		const tono = clave ? 'normal' : 'vacio';
		l.casilla(`sig[${i}]`, x(i), SIGUIENTE.y, { w: CELDA.w, h: SIGUIENTE.h, lados: 'ninguno', tono, texto: clave ? sig ?? 'nulo' : undefined, mono: sig === null });
		l.casilla(`t[${i}]`, x(i), 0, { ...CELDA, indice: i, lados: 'ninguno', tono });
	});
	m.casillas.forEach(({ clave }, i) => {
		if (clave) {
			l.valor(clave, x(i), 0, { w: CELDA.w - 8, h: CELDA.h - 8, insignia: conNaturales ? m.naturalDe(clave.v) : undefined });
		}
	});
}

function dibujarZonas(l, m, x) {
	const zona = (id, desde, hasta, texto) => l.tramo(id, x(desde) - CELDA.w / 2 + 3, x(hasta) + CELDA.w / 2 - 3, ZONAS, texto);
	zona('principal', 0, m.principal - 1, 'zona principal: casillas naturales');
	zona('sotano', m.principal, m.total - 1, 'sótano');
}

// ---- Los enlaces ----------------------------------------------------------------

/** Los enlaces que hay ahora mismo, y si la clave en curso ha pasado por ellos. */
export function enlacesDe(m) {
	const camino = m.viaje?.camino || [];
	return m.casillas.flatMap(({ clave, sig }, i) => (clave && sig !== null ? [{ de: i, a: sig, recorrido: camino.includes(i) && camino.includes(sig) }] : []));
}

function dibujarEnlaces(l, m) {
	const arcos = enlacesDe(m);
	const pisos = repartirEnPisos(arcos);
	const salto = pisos > 1 ? Math.min(20, ALTURA / (pisos - 1)) : 0;
	for (const { de, a, piso, recorrido } of arcos) {
		l.arista(`sig${de}`, `sig[${de}]`, `sig[${a}]`, {
			ruta: 'sobre', desvio: PISO - 30 + piso * salto, puerto: { lado: 'arriba', dx: separar(arcos, de, a, 10) }, puertoFin: { lado: 'arriba', dx: separar(arcos, a, de, 10) }, estado: recorrido ? 'activo' : undefined
		});
	}
}

/** Los arcos que se cruzarían van a distinta altura, los más largos por encima. Devuelve cuántas alturas hacen falta. */
export function repartirEnPisos(arcos) {
	const pisos = [];
	const extremos = ({ de, a }) => [Math.min(de, a), Math.max(de, a)];
	const largo = arco => Math.abs(arco.a - arco.de);
	for (const arco of [...arcos].sort((p, q) => largo(p) - largo(q))) {
		const [desde, hasta] = extremos(arco);
		const cabe = piso => piso.every(([d, h]) => hasta <= d || desde >= h);
		arco.piso = pisos.findIndex(cabe);
		if (arco.piso < 0) {
			arco.piso = pisos.push([]) - 1;
		}
		pisos[arco.piso].push([desde, hasta]);
	}
	return pisos.length;
}

/**
 * Cuánto se aparta del centro de una casilla el enlace que la une con otra. Si
 * entra uno y sale otro, cada cual va por su lado, sin cruzarse.
 */
export function separar(arcos, i, otra, cuanto) {
	const vecinas = arcos.flatMap(({ de, a }) => (de === i ? [a] : a === i ? [de] : [])).filter(j => j !== otra);
	if (vecinas.length === 0) {
		return 0;
	}
	return 1 / (otra - i) > 1 / (vecinas[0] - i) ? cuanto : -cuanto;
}

// ---- Las claves que están fuera ---------------------------------------------------

/** La clave en curso, debajo de la casilla que está mirando, con la cuenta o con lo que busca. */
function dibujarClave(l, m, x) {
	const { dato, papel, natural, calculando, camino } = m.viaje;
	if (!papel || m.claves.includes(dato)) {
		return;
	}
	const i = camino.at(-1) ?? natural;
	const alaDerecha = i < m.total / 2;
	const cuenta = `${mostrar(dato.v)} ÷ ${m.principal} = ${Math.floor(dato.v / m.principal)}, resto ${natural}`;
	l.casilla('mano', x(i), MANO, { w: 48, h: 36 });
	l.valor(dato, x(i), MANO, { w: 40, h: 28 });
	l.rotulo('papel', x(i) + (alaDerecha ? 34 : -34), MANO, calculando ? cuenta : papel, { clase: calculando ? 'dato' : 'nota', ancla: alaDerecha ? 'inicio' : 'fin' });
}

function dibujarFuera(l, m) {
	m.fuera.forEach((dato, k) => {
		l.valor(dato, (k - (m.fuera.length - 1) / 2) * 48, MANO, { w: 42, h: 32, tono: 'a' });
	});
	if (m.fuera.length > 0) {
		l.rotulo('fuera', 0, MANO + 30, m.fuera.length === 1 ? 'espera para entrar' : 'esperan para entrar');
	}
}
