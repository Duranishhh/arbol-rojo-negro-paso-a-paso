import { letraDe } from '../../_comun/rejilla.js';

const ANCHO = 58;
const ALTO = 50;

/** Tres números por casilla: la suma arriba y, debajo, sus dos partes. */
export function dibujarSumas(l, m, ajustes) {
	dibujarPlanoConSumas(l, m, ajustes);
	dibujarLado(l, m);
}

export function dibujarSoloSumas(l, m, ajustes) {
	dibujarPlanoConSumas(l, m, ajustes);
	dibujarClaveDebajo(l, m);
}

function dibujarPlanoConSumas(l, m, ajustes) {
	const { pos } = dibujarPlano(l, m, () => undefined);
	for (const c of conNumero(m)) {
		const [x, y] = pos(c.f, c.c);
		const { recorrido, falta } = m.partes(c);
		l.rotulo(`suma.${c.id}`, x, y - 9, m.numero(c), { clase: 'dato' });
		l.rotulo(`recorrido.${c.id}`, x - 20, y + 10, recorrido, { ancla: 'inicio' });
		l.rotulo(`falta.${c.id}`, x + 20, y + 10, falta, { ancla: 'fin' });
	}
	// Las flechas pasan por donde no hay ningún número.
	dibujarEncima(l, m, ajustes, { alLado: -9, arriba: -19, abajo: 11 });
}

/** Un solo número por casilla. */
export function dibujarUnNumero(l, m, ajustes) {
	dibujarPlanoConUnNumero(l, m, ajustes);
	dibujarLado(l, m);
}

export function dibujarSoloUnNumero(l, m, ajustes) {
	dibujarPlanoConUnNumero(l, m, ajustes);
	dibujarClaveDebajo(l, m);
}

function dibujarPlanoConUnNumero(l, m, ajustes) {
	dibujarPlano(l, m, c => (c.id in m.recorrido ? m.numero(c) : undefined));
	dibujarEncima(l, m, ajustes, { alLado: 0, arriba: -12, abajo: 12 });
}

const conNumero = m => Object.keys(m.recorrido).map(id => m.casillas[id]);

function dibujarEncima(l, m, { flechas = true }, sitio) {
	if (flechas) {
		dibujarFlechas(l, m, sitio);
	}
	if (m.midiendo) {
		dibujarMedida(l, m);
	}
}

// ---- El plano ------------------------------------------------------------------

function dibujarPlano(l, m, texto) {
	const plano = l.matriz('m', m.filas, m.columnas, (f, c) => {
		const casilla = m.en(f, c);
		return { tono: tonoDe(m, casilla), texto: texto(casilla) };
	}, { w: ANCHO, h: ALTO, cabFilas: f => f + 1, cabColumnas: letraDe });
	for (const que of ['salida', 'meta']) {
		if (!(m[que].id in m.recorrido)) {
			l.rotulo(que, ...plano.pos(m[que].f, m[que].c), que);
		}
	}
	return plano;
}

function tonoDe(m, casilla) {
	if (casilla.muro) {
		return 'negro';
	}
	return { salida: 'c', meta: 'd' }[m.quienEsta(casilla)] ?? (casilla.suelo === 'arena' ? 'b' : 'normal');
}

/** De cada casilla a la que da su mejor camino, cruzando solo el borde. */
function dibujarFlechas(l, m, { alLado, arriba, abajo }) {
	for (const [id, previa] of Object.entries(m.previo).filter(([, p]) => p)) {
		const [de, a] = [m.casillas[id], m.casillas[previa]];
		const lado = a.c - de.c;
		const sube = a.f < de.f;
		const puertos = lado !== 0
			? { puerto: { dx: lado * 15, dy: alLado }, puertoFin: { dx: -lado * 15, dy: alLado } }
			: { puerto: { dx: 0, dy: sube ? arriba : abajo }, puertoFin: { dx: 0, dy: sube ? abajo : arriba } };
		l.arista(`${id}.previo`, id, previa, { ...puertos, estado: m.camino.includes(de) && m.camino.includes(a) ? 'solucion' : undefined });
	}
}

/** Las columnas y las filas que se cuentan para estimar. */
function dibujarMedida(l, m) {
	const { salida, meta } = m;
	const { filas, columnas } = m.medidas(salida);
	const codo = m.en(salida.f, meta.c);
	const hacia = Math.sign(meta.c - salida.c);
	const baja = Math.sign(meta.f - salida.f);
	const opciones = { flecha: false, estado: 'comparando' };
	if (columnas > 0) {
		l.arista('medida.columnas', salida.id, codo.id, { ...opciones, puerto: { dx: hacia * ANCHO / 2, dy: 0 }, puertoFin: { dx: filas > 0 ? 0 : -hacia * ANCHO / 2, dy: 0 }, peso: `columnas: ${columnas}` });
	}
	if (filas > 0) {
		l.arista('medida.filas', codo.id, meta.id, { ...opciones, puerto: { dx: 0, dy: columnas > 0 ? 0 : baja * ALTO / 2 }, puertoFin: { dx: 0, dy: -baja * ALTO / 2 }, peso: `filas: ${filas}` });
	}
}

// ---- Al lado --------------------------------------------------------------------

function dibujarLado(l, m) {
	l.grupo('lado', null, lado => {
		lado.grupo('clave', 'En cada casilla', g => dibujarClave(g, m));
		if (m.camino.length === 0 && m.espera.length + m.salidas.length > 0) {
			lado.grupo('espera', 'En espera, por orden', g => dibujarEspera(g, m), { alinear: 'inicio', separacion: 24 });
		}
	}, { donde: 'derecha', separacion: 34, alinear: 'inicio' });
}

function dibujarClaveDebajo(l, m) {
	l.grupo('clave', 'En cada casilla', g => dibujarClave(g, m), { donde: 'abajo', separacion: 20, alinear: 'inicio' });
}

/** Una casilla de muestra con el nombre de cada número. */
function dibujarClave(l, m) {
	const partes = m.nombresDeLosNumeros;
	const ancho = partes.length > 1 ? 156 : 90;
	l.casilla('muestra', ancho / 2, 0, { w: ancho, h: ALTO });
	if (partes.length === 1) {
		l.rotulo('muestra.numero', ancho / 2, 0, partes[0]);
	}
	else {
		const [suma, recorrido, falta] = partes;
		l.rotulo('muestra.suma', ancho / 2, -10, suma, { clase: 'fuerte' });
		l.rotulo('muestra.recorrido', 8, 12, recorrido, { ancla: 'inicio' });
		l.rotulo('muestra.falta', ancho - 8, 12, falta, { ancla: 'fin' });
	}
	if (m.todas().some(c => c.suelo === 'arena')) {
		l.casilla('muestra.arena', 11, 44, { w: 22, h: 22, tono: 'b' });
		l.rotulo('nombre.arena', 30, 44, 'arena: entrar cuesta 3', { ancla: 'inicio' });
	}
}

const MAXIMO = 12;

function dibujarEspera(l, m) {
	const ficha = 72;
	if (m.espera.length === 0) {
		l.casilla('nadie', ficha / 2, 0, { w: ficha, h: 30, tono: 'vacio' });
		return;
	}
	m.espera.slice(0, MAXIMO).forEach((c, i) => {
		l.ficha(`e.${c.id}`, ficha / 2 + (i % 2) * 84, Math.floor(i / 2) * 36, {
			campos: [{ nombre: 'dato', texto: c.v, w: 32 }, { nombre: 'dato', texto: m.numero(c), w: 40 }], h: 30, desde: `/${c.id}`
		});
	});
	if (m.espera.length > MAXIMO) {
		l.rotulo('mas', 0, MAXIMO / 2 * 36 - 4, `y ${m.espera.length - MAXIMO} más`, { ancla: 'inicio' });
	}
}
