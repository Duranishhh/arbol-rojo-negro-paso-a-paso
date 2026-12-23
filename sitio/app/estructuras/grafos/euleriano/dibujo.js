import { dibujarGrafo } from '../../_comun/grafo.js';
import { medir } from '../../../vista/medidas.js';

const ALTO = 32;
/** Paradas por renglón: con más aristas, la fila sigue debajo. */
const porRenglon = l => (l.estrecho ? 12 : 18);

export function dibujarConPila(l, m, ajustes) {
	dibujarComun(l, m, ajustes, [['Pila, desde la base', 'pila', m.pila, 0], ['Recorrido', 'recorrido', m.recorrido, m.aristas.length + 1 - m.recorrido.length]]);
	if (m.pila.length > 0) {
		l.puntero('cima', m.pila.at(-1).id, { fijo: true, lado: 'arriba' });
	}
}

export function dibujarTrazo(l, m, ajustes) {
	dibujarComun(l, m, ajustes, [['Recorrido', 'recorrido', m.recorrido, 0]]);
}

function dibujarComun(l, m, ajustes, filas) {
	dibujarGrafo(l, m, ajustes, { peso: e => m.numero[e.id] });
	if (m.vertices.length === 0) {
		return;
	}
	const { x, y } = debajoDe(m, ajustes);
	if (m.grados) {
		dibujarGrados(l, m, ajustes);
		l.rotulo('nota', x, y + 26, m.dirigido ? 'Junto a cada vértice: entran / salen' : 'Junto a cada vértice, su grado');
	}
	else if (m.pila.length + m.recorrido.length > 0) {
		dibujarFilas(l, m, x, y + (l.estrecho && filas.length > 1 ? 80 : 56), filas);
	}
}

const sitioDe = (v, ajustes) => ajustes.posiciones?.[v.id] || [v.x, v.y];

/** El centro del grafo y dónde acaba por abajo, sin contar los arcos. */
function debajoDe(m, ajustes) {
	const sitios = m.vertices.map(v => sitioDe(v, ajustes));
	const xs = sitios.map(s => s[0]);
	return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.max(...sitios.map(s => s[1])) + 34 };
}

// ---- Los grados -----------------------------------------------------------------

function dibujarGrados(l, m, ajustes) {
	for (const v of m.vertices) {
		const [x, y] = sitioDe(v, ajustes);
		const { grado, entran, salen } = m.grados[v.id];
		const [dx, dy] = ladoLibre(m, v, ajustes);
		// En diagonal se aparta más: en esa esquina va la insignia del vértice.
		const lejos = Math.abs(dx * dy) > 0.1 ? 1.3 : 1;
		l.rotulo(`grado.${v.id}`, x + dx * (m.dirigido ? 50 : 42) * lejos, y + dy * 40 * lejos, m.dirigido ? `${entran} / ${salen}` : grado, { clase: 'fuerte' });
	}
}

/** De ocho direcciones, la más alejada de las aristas del vértice. */
function ladoLibre(m, v, ajustes) {
	const [x, y] = sitioDe(v, ajustes);
	const ocupados = m.aristas.filter(e => e.de === v.id || e.a === v.id).map(e => {
		const [vx, vy] = sitioDe(m.vertice(e.de === v.id ? e.a : e.de), ajustes);
		return Math.atan2(vy - y, vx - x);
	});
	let mejor = null;
	for (let i = 0; i < 8; i++) {
		// Se empieza por debajo: a igualdad, es donde se espera encontrarlo.
		const angulo = Math.PI / 2 + i * Math.PI / 4;
		const hueco = Math.min(Math.PI, ...ocupados.map(o => Math.acos(Math.cos(o - angulo))));
		if (!mejor || hueco > mejor.hueco + 0.01) {
			mejor = { hueco, lado: [Math.cos(angulo), Math.sin(angulo)] };
		}
	}
	return mejor.lado;
}

// ---- La pila y el recorrido -----------------------------------------------------

/** En el móvil el título va encima, y en la pila tiene que dejar sitio al puntero. */
const alturaTitulo = nombre => (nombre === 'pila' ? 66 : 32);

/**
 * Todas las filas tienen un hueco por parada. La pila se llena por la izquierda y
 * el recorrido por la derecha: al final, lo apilado cae justo en los huecos libres.
 */
function dibujarFilas(l, m, x, y, filas) {
	const huecos = m.aristas.length + 1;
	const ancho = Math.max(ALTO, ...m.vertices.map(v => Math.ceil(medir(v.id)) + 16));
	const maximo = porRenglon(l);
	const columnas = Math.min(maximo, huecos);
	const margen = l.estrecho ? 0 : 150;
	const izquierda = x - (columnas * ancho + margen) / 2 + margen;
	const renglones = Math.ceil(huecos / maximo);
	// Entre los renglones de la pila tiene que caber el puntero a la cima.
	const interlinea = ALTO + (filas.length > 1 ? 44 : 6);
	const salto = (renglones - 1) * interlinea + ALTO + (l.estrecho ? 46 : 28);
	filas.forEach(([titulo, nombre, paradas, desde], f) => {
		const arriba = y + f * salto + (l.estrecho ? 18 : 0);
		const sitio = i => [izquierda + (i % maximo + 0.5) * ancho, arriba + Math.floor(i / maximo) * (nombre === 'pila' ? interlinea : ALTO + 6)];
		l.rotulo(`${nombre}.titulo`, izquierda - (l.estrecho ? 0 : margen), l.estrecho ? arriba - alturaTitulo(nombre) : arriba, titulo, { clase: 'titulo', ancla: 'inicio' });
		for (let i = 0; i < huecos; i++) {
			l.casilla(`${nombre}[${i}]`, ...sitio(i), { w: ancho, h: ALTO, tono: i >= desde && i < desde + paradas.length ? 'normal' : 'vacio' });
		}
		paradas.forEach((parada, i) => l.valor({ ...parada, desde: `/${parada.v}` }, ...sitio(desde + i), { w: ancho - 6, h: ALTO - 6, exacto: true }));
	});
}
