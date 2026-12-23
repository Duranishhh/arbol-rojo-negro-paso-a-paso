import { medir } from '../../../vista/medidas.js';
import { idDeTramo, enTira } from './modelo.js';
import { curvaLibre } from './curvas.js';

const SALTO_TIRA = 88;
const FILA = 32;
const MAX_FILAS = 7;

/** La red; debajo, el camino o la cola; a la derecha, los caminos ya usados. */
export function dibujar(l, m, ajustes) {
	if (sinVertices(l, m)) {
		return;
	}
	dibujarRed(l, m, ajustes);
	const zona = zonaDe(m, ajustes);
	dibujarDebajo(l, m, zona);
	dibujarCuenta(l, m, l.estrecho ? { x: zona.x1, y: zona.y2 + 146 } : { x: zona.x2 + 46, y: zona.y1 });
}

/** La red y, al lado, por dónde se puede mover todavía algo. */
export function dibujarConResidual(l, m, ajustes) {
	if (sinVertices(l, m)) {
		return;
	}
	dibujarRed(l, m, ajustes);
	const zona = zonaDe(m, ajustes);
	const aparte = l.estrecho ? [0, zona.y2 - zona.y1 + 70] : [zona.x2 - zona.x1 + 60, 0];
	l.grupo('residual', null, g => dibujarResidual(g, m, ajustes, aparte), { donde: 'aqui' });
	if (!l.estrecho) {
		dibujarDebajo(l, m, zona);
	}
	l.rotulo('total', zona.x1, zona.y1 - 48, `Flujo total: ${m.total()}`, { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('queda', zona.x1 + aparte[0], zona.y1 + aparte[1] - 48, 'Lo que aún se puede mover', { clase: 'titulo', ancla: 'inicio' });
}

function sinVertices(l, m) {
	if (m.vertices.length === 0) {
		l.rotulo('vacio', 0, 0, 'No hay vértices: añade uno.');
	}
	return m.vertices.length === 0;
}

const sitioDe = (ajustes, v) => ajustes.posiciones?.[v.id] || [v.x, v.y];

function zonaDe(m, ajustes) {
	const [xs, ys] = [0, 1].map(i => m.vertices.map(v => sitioDe(ajustes, v)[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y1: Math.min(...ys) - 22, y2: Math.max(...ys) + 40 };
}

// ---- La red ---------------------------------------------------------------------

function dibujarRed(l, m, ajustes) {
	for (const v of m.vertices) {
		const [x, y] = sitioDe(ajustes, v);
		l.nodo(v.id, x, y, { texto: v.v, tono: tonoDe(m, v.id), insignia: lejaniaDe(m, v.id), insigniaEn: esquinaLibre(x, y) });
	}
	const hayVuelta = e => m.aristas.some(o => o.de === e.a && o.a === e.de);
	for (const e of m.aristas) {
		l.arista(e.id, e.de, e.a, { peso: rotuloDe(m, e), tono: tonoDeArista(m, e), ...(hayVuelta(e) ? { ruta: 'arco', curva: 0.2 } : {}) });
	}
	const sitio = id => sitioDe(ajustes, m.vertice(id));
	for (const t of marchaAtras(m)) {
		const peso = `−${m.cabe(t)}`;
		const aristas = [m.arista(t.arista), ...m.aristas.filter(e => e.id !== t.arista)].map(e => ({ p: sitio(e.de), q: sitio(e.a), letras: rotuloDe(m, e).length }));
		l.arista(idDeTramo(t), t.de, t.a, { peso, trazo: 'discontinuo', ruta: 'arco', curva: curvaLibre(sitio(t.de), sitio(t.a), peso.length, aristas) });
	}
	for (const nombre of ['fuente', 'sumidero']) {
		l.puntero(nombre, m.vertice(m[nombre]) ? m[nombre] : null, { fijo: true });
	}
}

const rotuloDe = (m, e) => `${m.flujoDe(e.id)}/${e.peso}`;

/** Al terminar, un color para la zona a la que se llega y otro para el resto. */
function tonoDe(m, v) {
	const enFuente = m.lado.length > 0 ? m.lado.includes(v) : v === m.fuente;
	return enFuente ? 'a' : m.lado.length > 0 || v === m.sumidero ? 'b' : 'normal';
}

/** Cuántas aristas hay hasta la fuente, mientras la búsqueda lo use. */
function lejaniaDe(m, v) {
	return m.lado.length > 0 ? undefined : (m.nivel || m.distancia)?.[v];
}

/** Las aristas suelen ir hacia el centro: el número se pone hacia fuera. */
const esquinaLibre = (x, y) => `${y < -20 ? 'arriba' : 'abajo'}-${x > 0 && Math.abs(y) <= 20 ? 'der' : 'izq'}`;

function tonoDeArista(m, e) {
	const pasa = m.flujoDe(e.id);
	return pasa === e.peso ? 'rojo' : m.apagada?.(e) ? 'tenue' : pasa > 0 ? 'fuerte' : 'normal';
}

/** Los tramos que se recorren al revés, en el camino o en lo que se lleva buscado. */
function marchaAtras(m) {
	const tramos = m.camino.length > 0 ? m.camino : Object.values(m.previo || {});
	return m.empujado || m.lado.length > 0 ? [] : tramos.filter(t => t.vuelta);
}

// ---- Lo que aún se puede mover ----------------------------------------------------

function dibujarResidual(l, m, ajustes, [dx, dy]) {
	for (const v of m.vertices) {
		const [x, y] = sitioDe(ajustes, v);
		l.nodo(v.id, x + dx, y + dy, { texto: v.v, tono: tonoDe(m, v.id) });
	}
	const tramos = m.vertices.flatMap(v => m.salidas(v.id));
	const acompanado = t => tramos.some(o => o.de === t.a && o.a === t.de);
	for (const t of tramos) {
		l.arista(idDeTramo(t), t.de, t.a, { peso: m.cabe(t), tono: m.sinUso?.(t) ? 'tenue' : t.vuelta ? 'd' : 'normal', trazo: t.vuelta ? 'discontinuo' : 'solido', ...(acompanado(t) ? { ruta: 'arco', curva: 0.12 } : {}) });
	}
}

// ---- Debajo: el camino o la cola --------------------------------------------------

/** El sitio se guarda siempre, para que la red no se mueva al aparecer el camino. */
function dibujarDebajo(l, m, { x1, y2 }) {
	const y = y2 + 60;
	l.reserva('sitio', x1 + 10, y + 12, 20, 60);
	if (m.camino.length > 0) {
		l.rotulo('camino.titulo', x1, y - 34, m.empujado ? 'Lo que queda en cada tramo' : 'El camino y lo que cabe en cada tramo', { clase: 'titulo', ancla: 'inicio' });
		dibujarTira(l, m, x1 + 22, y);
	}
	else if (m.cola?.length > 0) {
		l.grupo('cola', 'En espera: la cola', g => g.fila('q', m.cola, { x: x1 + (m.cola.length - 1) * 21 + 21, y, indices: false, w: 42, h: 38 }), { donde: 'aqui', mismosIds: true });
	}
}

function dibujarTira(l, m, x, y) {
	const vertices = [m.camino[0].de, ...m.camino.map(t => t.a)];
	const cifras = Math.max(...m.camino.map(t => String(m.cabe(t)).length));
	const ancho = SALTO_TIRA + 8 * Math.max(0, cifras - 2);
	const salto = l.estrecho ? Math.min(ancho, 400 / m.camino.length) : ancho;
	vertices.forEach((v, i) => l.nodo(`tira:${v}`, x + i * salto, y, { texto: v, w: 34, h: 34, tono: tonoDe(m, v) }));
	m.camino.forEach(t => l.arista(enTira(t), `tira:${t.de}`, `tira:${t.a}`, { peso: m.cabe(t), trazo: t.vuelta ? 'discontinuo' : 'solido' }));
}

// ---- La cuenta ----------------------------------------------------------------------

/** Una ficha por camino usado. Si son muchos, los del medio se resumen. */
function dibujarCuenta(l, m, { x, y }) {
	l.rotulo('total', x, y, `Flujo total: ${m.total()}`, { clase: 'titulo', ancla: 'inicio' });
	const sobran = m.caminos.length - MAX_FILAS;
	const filas = sobran > 0 ? m.caminos.slice(sobran + 1) : m.caminos;
	// Una flecha ocupa casi lo mismo que la letra más ancha.
	const ancho = Math.max(120, ...m.caminos.map(c => Math.ceil(medir(c.ruta.replaceAll('→', 'M'))) + 18));
	const cabeEn = i => y + 34 + i * FILA;
	if (sobran > 0) {
		l.rotulo('antes', x, cabeEn(0), `Caminos anteriores: ${sobran + 1}`, { ancla: 'inicio' });
	}
	filas.forEach((c, i) => {
		const ficha = l.ficha(c.id, 0, cabeEn(i + (sobran > 0 ? 1 : 0)), { campos: [{ nombre: 'dato', texto: c.ruta, w: ancho }, { nombre: 'dato', texto: `+${c.cuanto}`, w: Math.max(44, Math.ceil(medir(`+${c.cuanto}`)) + 20) }], h: 27 });
		ficha.x = x + ficha.w / 2;
	});
}
