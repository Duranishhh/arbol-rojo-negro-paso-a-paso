import { medir, anchoNodo, NODO } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { ficha } from './modelo.js';
import { dibujarFila } from './fila.js';

const ALTO = 34;
/** Lo que separa la lista de espera de lo que tiene a la izquierda. */
const AL_LADO = 50;

export function dibujarKahn(l, m, ajustes) {
	dibujar(l, m, ajustes, { titulo: 'Disponibles', lista: m.disponibles, insignia: v => (m.enMarcha && !m.tienePuesto(v.id) ? m.faltan[v.id] : undefined) });
}

export function dibujarProfundidad(l, m, ajustes) {
	// Arriba, la actual: la última en llegar.
	dibujar(l, m, ajustes, { titulo: 'A medias', lista: [...m.aMedias].reverse() });
}

/** El grafo, los puestos debajo y la lista de espera al lado. Al terminar, solo la fila. */
function dibujar(l, m, ajustes, { titulo, lista, insignia }) {
	if (m.vertices.length === 0) {
		l.rotulo('vacio', 0, 0, 'No hay tareas: añade una.');
		return;
	}
	const ancho = anchoDeFicha(m);
	if (m.enFila) {
		dibujarFila(l, m, zonaDeTodo(l, m, ajustes, ancho));
		return;
	}
	dibujarGrafo(l, m, ajustes, { insignia, insigniaEn: v => esquinaLibre(m, v, ajustes) });
	if (!m.enMarcha) {
		return;
	}
	const { x1, x2 } = zonaDelGrafo(m, ajustes);
	const debajo = { separacion: 28, alinear: 'inicio', mismosIds: true };
	if (!l.estrecho) {
		l.grupo('orden', 'Orden', g => ponerPuestos(g, m, ancho, Infinity), { ...debajo, alinear: 'centro' });
		l.grupo('lista', titulo, g => ponerLista(g, lista, ancho, i => [0, i * ALTO]), { donde: 'derecha', separacion: AL_LADO, alinear: 'inicio', mismosIds: true });
		return;
	}
	const caben = porRenglon(m.puestos.length, Math.floor((x2 - x1) / ancho));
	l.grupo('lista', titulo, g => ponerLista(g, lista, ancho, i => [(i % caben) * ancho, Math.floor(i / caben) * (ALTO + 6)]), debajo);
	l.grupo('orden', 'Orden', g => ponerPuestos(g, m, ancho, caben), debajo);
}

const ESQUINAS = { 'abajo-der': [1, 1], 'abajo-izq': [-1, 1], 'arriba-izq': [-1, -1] };

/** El número va en una esquina por la que no pase ninguna flecha, para no tapar su punta. */
function esquinaLibre(m, v, ajustes) {
	const [x, y] = sitioDe(v, ajustes);
	const rumbos = m.aristas.filter(e => e.de === v.id || e.a === v.id).map(e => {
		const [ox, oy] = sitioDe(m.vertice(e.de === v.id ? e.a : e.de), ajustes);
		return Math.atan2(oy - y, ox - x);
	});
	const despeje = esquina => {
		const [dx, dy] = ESQUINAS[esquina];
		return Math.min(Math.PI, ...rumbos.map(r => entreAngulos(r, Math.atan2(dy * NODO, dx * anchoNodo(v.v)))));
	};
	const esquinas = Object.keys(ESQUINAS);
	return esquinas.find(e => despeje(e) > 0.6) ?? esquinas.sort((p, q) => despeje(q) - despeje(p))[0];
}

const entreAngulos = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// ---- Medidas --------------------------------------------------------------------

/** Todas iguales, tan anchas como pida el nombre más largo. */
const anchoDeFicha = m => Math.max(36, ...m.vertices.map(v => Math.ceil(medir(v.v)) + 14));

/** Renglones igual de largos: mejor cuatro y cuatro que siete y uno. */
const porRenglon = (cuantas, tope) => Math.ceil(cuantas / Math.ceil(cuantas / tope));

/** Donde lo haya dejado el alumno al arrastrarlo, o el suyo. */
const sitioDe = (v, ajustes) => ajustes.posiciones?.[v.id] || [v.x, v.y];

function zonaDelGrafo(m, ajustes) {
	const cajas = m.vertices.map(v => {
		const [x, y] = sitioDe(v, ajustes);
		return { x1: x - anchoNodo(v.v) / 2, x2: x + anchoNodo(v.v) / 2, y1: y - NODO / 2, y2: y + NODO / 2 };
	});
	const de = (cual, lado) => Math[cual](...cajas.map(c => c[lado]));
	return { x1: de('min', 'x1'), x2: de('max', 'x2'), y1: de('min', 'y1'), y2: de('max', 'y2') };
}

/** El sitio del grafo con lo que tenía alrededor: ahí se pone la fila. */
function zonaDeTodo(l, m, ajustes, ancho) {
	const zona = zonaDelGrafo(m, ajustes);
	if (l.estrecho) {
		return zona;
	}
	const [centro, medio] = [(zona.x1 + zona.x2) / 2, ancho * m.puestos.length / 2];
	return { x1: Math.min(zona.x1, centro - medio), x2: Math.max(zona.x2, centro + medio) + AL_LADO + ancho, y1: zona.y1, y2: zona.y2 + 90 };
}

// ---- Las listas -----------------------------------------------------------------

function ponerLista(l, lista, ancho, sitio) {
	if (lista.length === 0) {
		l.casilla('lista[0]', ...sitio(0), { w: ancho, h: ALTO, tono: 'vacio' });
	}
	lista.forEach((id, i) => {
		const [x, y] = sitio(i);
		l.casilla(`lista[${i}]`, x, y, { w: ancho, h: ALTO, lados: 'ninguno' });
		ponerFicha(l, id, x, y, ancho);
	});
}

function ponerPuestos(l, m, ancho, caben) {
	m.puestos.forEach((id, i) => {
		const [x, y] = caben === Infinity ? [i * ancho, 0] : [(i % caben) * ancho, Math.floor(i / caben) * (ALTO + 26)];
		l.casilla(`puesto[${i}]`, x, y, { w: ancho, h: ALTO, indice: i + 1, lados: 'ninguno', tono: id ? 'normal' : 'vacio' });
		if (id) {
			ponerFicha(l, id, x, y, ancho);
		}
	});
}

/** Sale de su vértice la primera vez, y luego viaja de la lista a su puesto. */
const ponerFicha = (l, id, x, y, ancho) => l.valor({ id: ficha(id), v: id, desde: `/${id}` }, x, y, { w: ancho - 8, h: ALTO - 8 });
