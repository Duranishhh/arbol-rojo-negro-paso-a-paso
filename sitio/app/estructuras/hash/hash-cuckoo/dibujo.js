// Una tabla encima de la otra. Entre las dos, la clave que está fuera, con una
// flecha a la casa que le toca. Al lado (encima, si la pantalla es estrecha), la
// división de la que salen sus casas o las claves que esperan mientras se rehace.

import { medir } from '../../../vista/medidas.js';

const CELDA = 48;
const ALTURA = { A: -80, B: 80 };
const TITULO = { A: -140, B: 143 };
/** Ancho de la zona de al lado: lo que ocupa la división. */
const LADO = 290;
const POR_FILA = 5;

const equis = (m, i) => (i - (m.m - 1) / 2) * CELDA;
const borde = m => m.m * CELDA / 2;

/** Centro de la zona auxiliar. */
const zona = (l, m) => (l.estrecho ? { x: 0, y: -198 } : { x: borde(m) + 44 + LADO / 2, y: -24 });

export function dibujar(l, m, ajustes) {
	dibujarTabla(l, m, 'A');
	dibujarTabla(l, m, 'B');
	dibujarMudanzas(l, m, ajustes.casas);
	if (m.pendientes.length > 0) {
		dibujarPendientes(l, m);
	}
	else if (m.viaje) {
		dibujarDivision(l, m);
	}
	if (m.viaje && !m.viaje.dentro) {
		dibujarViajera(l, m);
	}
	if (!l.estrecho && (m.viaje || m.pendientes.length > 0)) {
		l.reserva('lado', zona(l, m).x, 0, LADO, 10);
	}
	if (m.desalojos > 0) {
		const texto = `Desalojos: ${m.desalojos} de ${m.tope}`;
		if (l.estrecho) {
			l.rotulo('desalojos', -borde(m), TITULO.B + 26, texto, { clase: 'fuerte', ancla: 'inicio' });
		}
		else {
			l.rotulo('desalojos', zona(l, m).x, TITULO.B, texto, { clase: 'fuerte' });
		}
	}
}

function dibujarTabla(l, m, tabla) {
	const y = ALTURA[tabla];
	m.tablas[tabla].forEach((dato, i) => {
		const lados = i === 0 ? 'izq' : i === m.m - 1 ? 'der' : 'ninguno';
		l.casilla(`${tabla}[${i}]`, equis(m, i), y, { w: CELDA, h: CELDA, indice: i, ladoIndice: tabla === 'A' ? 'arriba' : 'abajo', lados, tono: dato ? 'normal' : 'vacio' });
	});
	m.tablas[tabla].forEach((dato, i) => {
		if (dato) {
			l.valor(dato, equis(m, i), y, { w: CELDA - 10, h: CELDA - 10 });
		}
	});
	const izquierda = -borde(m);
	const nombre = `Tabla ${tabla}`;
	l.rotulo(`titulo${tabla}`, izquierda, TITULO[tabla], nombre, { clase: 'titulo', ancla: 'inicio' });
	l.rotulo(`regla${tabla}`, izquierda + medir(nombre, 14) + 14, TITULO[tabla], reglaDe(m, tabla), { ancla: 'inicio' });
}

/** La cuenta de la tabla o, si hay una clave en juego, la cuenta hecha. */
function reglaDe(m, tabla) {
	const { viaje } = m;
	if (!viaje || viaje.quieta || m.pendientes.length > 0) {
		return `casa: ${m.reglas()[`regla${tabla}`]}`;
	}
	const { base, factor, resto, suma, casa } = m.cuentaDe(tabla, viaje.dato.v);
	const cuenta = factor ? `${base} + ${factor} × ${resto} = ${suma}` : `${suma}`;
	return `casa de ${viaje.dato.v}: ${cuenta}${suma < m.m ? '' : `, entre ${m.m} sobra${casa === 1 ? '' : 'n'} ${casa}`}`;
}

/** Con el ajuste, la otra casa de cada clave. Al llegar al tope, solo la de las enredadas. */
function dibujarMudanzas(l, m, todas) {
	for (const [tabla, otra, dx] of [['A', 'B', -8], ['B', 'A', 8]]) {
		m.tablas[tabla].forEach((dato, i) => {
			const enredada = dato && m.conflicto?.includes(dato.id);
			if (!enredada && !(dato && todas && !m.conflicto)) {
				return;
			}
			const [sale, llega] = tabla === 'A' ? ['abajo', 'arriba'] : ['arriba', 'abajo'];
			l.arista(`${dato.id}.otra`, `${tabla}[${i}]`, `${otra}[${m.casa(otra, dato.v)}]`, { puerto: { lado: sale, dx }, puertoFin: { lado: llega, dx }, tono: tabla === 'A' ? 'a' : 'b' });
		});
	}
}

function dibujarViajera(l, m) {
	const { dato, papel, tabla, i, quieta } = m.viaje;
	const casas = { A: m.casa('A', dato.v), B: m.casa('B', dato.v) };
	const x = m.conflicto ? huecoEntreFlechas(m) : tabla ? equis(m, i) : (equis(m, casas.A) + equis(m, casas.B)) / 2;
	l.casilla('viajera', x, 0, { w: CELDA, h: 40 });
	l.valor(dato, x, 0, { w: CELDA - 8, h: 32 });
	const aLaIzquierda = x > borde(m) - 2 * CELDA;
	l.rotulo('papel', x + (aLaIzquierda ? -32 : 32), 0, papel, { ancla: aLaIzquierda ? 'fin' : 'inicio' });
	if (quieta) {
		return;
	}
	// En un ciclo llegan varias flechas a la misma casilla: esta entra por el borde más cercano.
	const alBorde = casa => (m.conflicto ? 18 * Math.sign(x - equis(m, casa)) : 0);
	for (const destino of ['A', 'B'].filter(t => m.conflicto || t !== tabla)) {
		l.arista(`ir${destino}`, 'viajera', `${destino}[${casas[destino]}]`, { puerto: destino === 'A' ? 'arriba' : 'abajo', puertoFin: { lado: destino === 'A' ? 'abajo' : 'arriba', dx: alBorde(casas[destino]) }, estado: 'activo' });
	}
}

/** La columna más apartada de las flechas de las enredadas, que cruzan por el medio de sus dos casas. */
function huecoEntreFlechas(m) {
	const cruces = m.claves.filter(d => m.conflicto.includes(d.id)).map(d => (equis(m, m.casa('A', d.v)) + equis(m, m.casa('B', d.v))) / 2);
	const holgura = x => Math.min(2 * CELDA, ...cruces.map(cruce => Math.abs(cruce - x)));
	const cercania = x => Math.abs(x - equis(m, m.viaje.i));
	const columnas = m.tablas.A.map((_, i) => equis(m, i));
	return columnas.sort((p, q) => holgura(q) - holgura(p) || cercania(p) - cercania(q))[0];
}

function dibujarPendientes(l, m) {
	const { x, y } = zona(l, m);
	const columnas = l.estrecho ? m.pendientes.length : Math.min(POR_FILA, m.pendientes.length);
	m.pendientes.forEach((dato, k) => {
		if (dato) {
			const columna = k % columnas - (columnas - 1) / 2;
			l.valor(dato, x + columna * CELDA, y + Math.floor(k / columnas) * 42, { w: CELDA - 6, h: 32, tono: 'a' });
		}
	});
	l.rotulo('espera', x, y - 34, m.pendientes.some(Boolean) ? 'esperan turno' : 'ya no espera ninguna');
}

/** clave = veces × tamaño + lo que sobra, en cajas con su nombre encima. */
function dibujarDivision(l, m) {
	const { x, y } = zona(l, m);
	const clave = m.viaje.dato.v;
	const cajas = [['clave', clave, 'clave'], ['veces', Math.floor(clave / m.m), 'veces'], ['tamano', m.m, 'casillas'], ['sobra', clave % m.m, 'sobra']];
	const paso = (LADO - 54) / 3;
	cajas.forEach(([id, valor, nombre], k) => {
		const cx = x + (k - 1.5) * paso;
		l.nodo(id, cx, y, { texto: String(valor), forma: 'caja', w: 54, h: 38 });
		l.rotulo(`${id}.nombre`, cx, y - 34, nombre);
		if (k > 0) {
			l.rotulo(`signo${k}`, cx - paso / 2, y, ['=', '×', '+'][k - 1], { clase: 'dato' });
		}
	});
}
