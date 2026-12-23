import { colocarArbol } from '../../../vista/disposicion.js';
import { LADO, alargar, frente, largo } from './plano.js';

// A la izquierda, las paredes en el plano; a la derecha, el árbol. Un trozo tiene el
// mismo id en los dos sitios, así que se señala a la vez. Mientras se reparte, azul
// es delante del corte y amarillo, detrás.

const ESCALA = 3.6;
const ANCHO = LADO * ESCALA;
const NIVEL = 84;
const NIVEL_JUNTO = 62;
const NODO = 44;
const FICHA = 48;
const TONO = { delante: 'a', detras: 'b' };
const ROTULO = { delante: 'delante', detras: 'detrás' };
const FRANJA = 34;
const CHAPA = 13;

const px = x => x * ESCALA;
const py = y => -y * ESCALA;

export function dibujarAmbos(l, m) {
	l.grupo('plano', null, g => dibujarPlano(g, m));
	l.grupo('arbol', null, g => dibujarArbol(g, m), { donde: 'derecha', separacion: 60, alinear: m.raiz ? 'inicio' : 'centro' });
}

export const dibujarSoloPlano = (l, m) => l.grupo('plano', null, g => dibujarPlano(g, m));

export const dibujarSoloArbol = (l, m) => l.grupo('arbol', null, g => dibujarArbol(g, m));

/** De qué lado del corte actual ha quedado un trozo, si se está repartiendo. */
function tonoDe(m, t) {
	if (!m.ojo && m.actual?.delante?.pendientes.includes(t)) {
		return TONO.delante;
	}
	return !m.ojo && m.actual?.detras?.pendientes.includes(t) ? TONO.detras : 'normal';
}

// ---- El plano -------------------------------------------------------------------

function dibujarPlano(l, m) {
	l.region('fondo', px(LADO / 2), py(LADO / 2), ANCHO, ANCHO, { tono: 'borde' });
	const tramos = m.raiz ? m.trozos() : m.paredes;
	const chapas = repartirChapas(tramos, m.ojo);
	dibujarEsquinas(l);
	m.nodos().filter(n => n.corta).forEach(n => {
		const { p, q } = alargar(n.tiene[0].recta, n.region);
		raya(l, `corte.${n.id}`, p, q, { tono: 'tenue' });
	});
	if (m.actual && m.actual !== m.raiz && !m.ojo) {
		dibujarBorde(l, m.actual.region);
	}
	tramos.forEach(t => dibujarPared(l, t, chapas.get(t), tonoDe(m, t)));
	const ocupado = [...chapas.values()].flatMap(contorno);
	if (m.ojo) {
		m.turno.forEach(t => ['p', 'q'].forEach(e => raya(l, `mira.${t.id}.${e}`, m.ojo, t[e], { trazo: 'punteado' })));
		dibujarObservador(l, m.ojo, ocupado, tramos.flatMap(puntosDe));
		dibujarFranja(l, m);
	}
	if (m.actual?.corta && m.turno.length === 0) {
		const { region, tiene } = m.actual;
		const bordes = region.map((p, i) => ({ p, q: region[(i + 1) % region.length] }));
		const otrosCortes = m.nodos().filter(n => n.corta && n !== m.actual).map(n => alargar(n.tiene[0].recta, n.region));
		const rayas = [...tramos.filter(t => !tiene.includes(t)), ...bordes, ...otrosCortes];
		rotularLados(l, m.actual, ocupado, rayas.flatMap(puntosDe));
	}
}

/** Las coordenadas de las esquinas, para saber qué números escribir. */
function dibujarEsquinas(l) {
	l.rotulo('esquina.origen', 0, 13, '0, 0', { ancla: 'inicio' });
	l.rotulo('esquina.x', ANCHO, 13, '100, 0', { ancla: 'fin' });
	l.rotulo('esquina.y', 0, -ANCHO - 13, '0, 100', { ancla: 'inicio' });
}

const raya = (l, id, p, q, opciones) => l.linea(id, px(p.x), py(p.y), px(q.x), py(q.y), opciones);

/** El contorno de la región en la que se está trabajando. */
function dibujarBorde(l, region) {
	region.forEach((p, i) => raya(l, `borde.${i}`, p, region[(i + 1) % region.length], { estado: 'comparando' }));
}

function dibujarPared(l, t, chapa, tono) {
	raya(l, `pared.${t.id}`, t.p, t.q, { tono });
	['p', 'q'].forEach(e => l.nodo(`punta.${t.id}.${e}`, px(t[e].x), py(t[e].y), { forma: 'punto', w: 7, h: 7, tono: 'tinta' }));
	l.nodo(`chapa.${t.id}`, chapa.x, chapa.y, { forma: 'punto', w: 26, h: 26, tono });
	l.valor(t, chapa.x, chapa.y, { w: 24, h: 24, exacto: true, forma: 'circulo', tono });
}

const contorno = ({ x, y }) => [{ x, y }, { x, y: y - CHAPA }, { x: x - CHAPA, y }, { x: x + CHAPA, y }, { x, y: y + CHAPA }];
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Dónde va el nombre de cada pared, sin que se pisen entre ellos ni tapen un cruce. */
function repartirChapas(tramos, ojo) {
	const chapas = new Map();
	const puntos = new Map(tramos.map(t => [t, puntosDe(t)]));
	const quien = ojo && { x: px(ojo.x), y: py(ojo.y) };
	// Las más cortas eligen antes, que tienen menos sitios.
	for (const t of [...tramos].sort((a, b) => largo(a) - largo(b))) {
		const puestas = [...chapas.values()];
		const rayas = tramos.filter(o => o !== t).flatMap(o => puntos.get(o));
		const estorbo = s => falta(s, puestas, 34) * 4 + falta(s, quien ? [quien] : [], 26) * 4 + falta(s, rayas, CHAPA + 4);
		chapas.set(t, sitiosDeChapa(t).reduce((a, b) => (estorbo(b) < estorbo(a) - 0.5 ? b : a)));
	}
	return chapas;
}

/** Cuánto le falta a un sitio para estar a esa distancia de todo lo demás. */
const falta = (sitio, cosas, minimo) => Math.max(0, ...cosas.map(c => minimo - distancia(sitio, c)));

/** Sitios para el nombre, por preferencia: el medio de la pared, el resto de ella y, si es muy corta, alrededor. */
function sitiosDeChapa(t) {
	const punto = parte => ({ x: px(t.p.x + parte * (t.q.x - t.p.x)), y: py(t.p.y + parte * (t.q.y - t.p.y)) });
	const medida = largo(t) * ESCALA;
	if (medida > 42) {
		const margen = 21 / medida;
		return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88].filter(k => k >= margen && k <= 1 - margen).map(punto);
	}
	const c = punto(0.5);
	const n = normal(t);
	const alrededor = [20, 32, 46].flatMap(r => [0, 180, 45, 135, 225, 315, 90, 270].map(grados => {
		const a = grados * Math.PI / 180;
		const lejos = r + Math.abs(Math.sin(a)) * medida / 2;
		return { x: c.x + lejos * (n.x * Math.cos(a) - n.y * Math.sin(a)), y: c.y + lejos * (n.y * Math.cos(a) + n.x * Math.sin(a)) };
	}));
	return alrededor.filter(s => s.x > 14 && s.x < ANCHO - 14 && s.y < -14 && s.y > 14 - ANCHO);
}

/** Dirección de «delante» en el dibujo, donde la y crece hacia abajo. */
function normal({ recta }) {
	const w = largo(recta);
	return { x: -(recta.q.y - recta.p.y) / w, y: -(recta.q.x - recta.p.x) / w };
}

/** Puntos repartidos por un segmento, para no escribir encima. */
function puntosDe({ p, q }) {
	const partes = Math.max(1, Math.round(largo({ p, q }) / 5));
	return Array.from({ length: partes + 1 }, (_, i) => ({ x: px(p.x + (i / partes) * (q.x - p.x)), y: py(p.y + (i / partes) * (q.y - p.y)) }));
}

/** «delante» y «detrás», a cada lado del corte y donde menos estorben. */
function rotularLados(l, n, ocupado, rayas) {
	const recta = alargar(n.tiene[0].recta, n.region);
	const dir = normal(n.tiene[0]);
	for (const [lado, s] of [['delante', 1], ['detras', -1]]) {
		const aparte = 6 + Math.abs(dir.x) * 26 + Math.abs(dir.y) * 9;
		const partes = [0.06, 0.12, 0.18, 0.25, 0.32, 0.4, 0.5, 0.6, 0.68, 0.75, 0.82, 0.88, 0.94];
		const sitios = [aparte, aparte + 18].flatMap(lejos => partes.map(t => ({
			x: px(recta.p.x + t * (recta.q.x - recta.p.x)) + s * dir.x * lejos,
			y: py(recta.p.y + t * (recta.q.y - recta.p.y)) + s * dir.y * lejos
		})));
		const sitio = masDespejado(sitios, ocupado, rayas, 25);
		l.rotulo(`lado.${lado}`, sitio.x, sitio.y, ROTULO[lado], { clase: 'titulo' });
		ocupado.push(sitio, { x: sitio.x - 25, y: sitio.y }, { x: sitio.x + 25, y: sitio.y });
	}
}

/**
 * El mejor sitio para un texto que ocupa «mitad» a cada lado. Lo que nunca debe
 * pisar es lo ocupado (nombres, observador); una raya por debajo molesta menos.
 */
function masDespejado(sitios, ocupado, rayas, mitad) {
	const hueco = (s, cosas) => Math.min(...cosas.map(o => Math.hypot(Math.max(0, Math.abs(o.x - s.x) - mitad), o.y - s.y)));
	const lejos = s => 4 * Math.min(14, hueco(s, ocupado)) + Math.min(24, hueco(s, rayas));
	const cabe = s => s.x > mitad + 4 && s.x < ANCHO - mitad - 4 && s.y < -10 && s.y > 10 - ANCHO;
	const buenos = sitios.filter(cabe);
	return (buenos.length ? buenos : sitios).reduce((a, b) => (lejos(b) > lejos(a) + 1 ? b : a));
}

function dibujarObservador(l, ojo, ocupado, paredes) {
	const [x, y] = [px(ojo.x), py(ojo.y)];
	const a = frente(ojo);
	l.nodo('ojo', x, y, { forma: 'punto', w: 15, h: 15, tono: 'tinta' });
	l.linea('ojo.mira', x, y, x + 30 * Math.cos(a), y - 30 * Math.sin(a), { flecha: true });
	ocupado.push({ x: x + 25 * Math.cos(a), y: y - 25 * Math.sin(a) });
	const sitios = [[0, 20], [0, -20], [54, 0], [-54, 0], [40, 20], [-40, 20], [40, -20], [-40, -20], [0, 34], [0, -34], [54, 34], [-54, 34], [54, -34], [-54, -34], [0, 48], [0, -48]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
	const sitio = masDespejado(sitios, ocupado, paredes, 42);
	l.rotulo('ojo.nombre', sitio.x, sitio.y, 'observador', { clase: 'fuerte' });
	ocupado.push({ x, y }, sitio, { x: sitio.x - 42, y: sitio.y }, { x: sitio.x + 42, y: sitio.y });
}

/** La vuelta entera del observador, estirada: aquí se ve quién tapa a quién. */
function dibujarFranja(l, m) {
	const y = 66;
	l.rotulo('franja.titulo', 0, 32, 'Lo que ve al dar una vuelta completa', { clase: 'titulo', ancla: 'inicio' });
	l.region('franja', ANCHO / 2, y, ANCHO, FRANJA, { tono: 'vacio' });
	const cuantos = new Map();
	for (const { de, a, quien } of m.vista) {
		const k = cuantos.get(quien) || 0;
		cuantos.set(quien, k + 1);
		const [x, w] = [((de + a) / 2) * ANCHO, (a - de) * ANCHO];
		const estado = m.turno.includes(quien) ? 'activo' : undefined;
		l.region(`visto.${quien.id}.${k}`, x, y, w, FRANJA, { tono: 'c', estado });
		if (w > quien.v.length * 9 + 3) {
			l.rotulo(`visto.${quien.id}.${k}.nombre`, x, y, quien.v, { clase: 'fuerte' });
		}
	}
	const rumbos = [['espalda', 0, 'inicio'], ['izquierda', 0.25], ['de frente', 0.5], ['derecha', 0.75], ['espalda', 1, 'fin']];
	rumbos.forEach(([texto, t, ancla], i) => l.rotulo(`rumbo.${i}`, t * ANCHO, y + 29, texto, { ancla }));
}

// ---- El árbol -------------------------------------------------------------------

function dibujarArbol(l, m) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const nivel = m.niveles() > 5 ? NIVEL_JUNTO : NIVEL;
	const anchoDe = n => NODO + (n.tiene.length + n.pendientes.length - 1) * FICHA;
	const puestos = colocarArbol(m.raiz, n => [n.delante, n.detras], anchoDe, l.estrecho ? 22 : 30);
	const lugar = new Map(puestos.map(p => [p.nodo, p]));
	for (const { nodo, x, nivel: k, padre, indice } of puestos) {
		dibujarNodo(l, m, nodo, x, k * nivel, anchoDe(nodo));
		if (padre) {
			const lado = indice ? 'detras' : 'delante';
			l.arista(`${padre.id}.${lado}`, padre.id, nodo.id, { flecha: false, tono: TONO[lado], puerto: 'abajo', puertoFin: 'arriba' });
			if (padre === m.raiz || padre === m.actual) {
				const arriba = lugar.get(padre);
				const s = indice ? 1 : -1;
				l.rotulo(`${padre.id}.${lado}.rotulo`, (arriba.x + x) / 2 + s * 10, (k - 0.5) * nivel - 5, ROTULO[lado], { ancla: indice ? 'inicio' : 'fin' });
			}
		}
	}
	if (m.ojo) {
		dibujarOrden(l, m, puestos, nivel);
	}
}

/** Primero lo que ya tiene el nodo y, detrás, lo que le queda por repartir. */
function dibujarNodo(l, m, n, x, y, w) {
	const tramos = [...n.tiene, ...n.pendientes];
	l.nodo(n.id, x, y, { w, tono: n.pendientes.length ? 'tenue' : 'normal' });
	tramos.forEach((t, i) => {
		const suyo = n.tiene.includes(t);
		l.valor(t, x + (i - (tramos.length - 1) / 2) * FICHA, y, { w: 32, h: 32, exacto: true, forma: 'circulo', tono: suyo && n.pendientes.length ? 'neutro' : tonoDe(m, t) });
	});
}

function dibujarOrden(l, m, puestos, nivel) {
	const porFila = 9;
	const y = (m.niveles() - 1) * nivel + 82;
	const centro = (Math.min(...puestos.map(p => p.x)) + Math.max(...puestos.map(p => p.x))) / 2;
	const x = centro - (Math.min(m.trozos().length, porFila) - 1) * 19;
	l.rotulo('orden.titulo', x - 16, y - 34, 'Orden de pintado', { clase: 'titulo', ancla: 'inicio' });
	m.trozos().forEach((_, i) => {
		const [cx, cy] = [x + (i % porFila) * 38, y + Math.floor(i / porFila) * 40];
		l.casilla(`orden.${i}`, cx, cy, { w: 34, h: 34, tono: 'vacio' });
		if (m.pintadas[i]) {
			l.valor(m.pintadas[i], cx, cy, { w: 30, h: 30, exacto: true, clave: `pintada.${i}` });
		}
	});
}
