import { dibujarGrafo } from '../../_comun/grafo.js';
import { medir } from '../../../vista/medidas.js';
import { enPila, enMarco } from './modelo.js';
import { enOrden } from './modelo-pila.js';
import { CLASES } from './modelo-aristas.js';

const LETRA = 30;
const MARCO = { alto: 32, vertice: 38, vecino: 30 };
/** Cuántos que esperan se dibujan. En un grafo muy tupido puede haber decenas. */
const CABEN = 10;

// ---- Las vistas -----------------------------------------------------------------

export function dibujarLlamadas(l, m, ajustes) {
	dibujarVertices(l, m, ajustes);
	if (m.entran.length === 0) {
		return;
	}
	const { x1, x2, y2 } = zonaDe(m, ajustes);
	const ordenes = [['Orden de entrada', letrasDeEntrada(m)], ['Orden de salida', letrasDeSalida(m)]];
	if (l.estrecho) {
		dibujarRenglones(l, x1, y2 + 30, [['Pila, desde la base', m.pila.map(({ v }) => ({ id: enPila(v), v, desde: `/${v}` }))], ...ordenes]);
		return;
	}
	dibujarRenglones(l, x1, y2 + 30, ordenes);
	dibujarPilaDeLlamadas(l, m, x2 + 124, y2 + 6);
}

export function dibujarTiempos(l, m, ajustes) {
	dibujarVertices(l, m, ajustes);
	if (m.entran.length > 0) {
		const { x1, x2, y2 } = zonaDe(m, ajustes);
		const alto = l.estrecho ? y2 + 40 + altoDeBarras(l, m) : y2 + 6;
		dibujarBarras(l, m, l.estrecho ? x1 : x2 + 56, alto);
	}
}

export function dibujarClases(l, m, ajustes) {
	const conNombre = cabenNombres(m, ajustes);
	const como = e => TRAZOS[m.clase[e.id]];
	dibujarVertices(l, m, ajustes, { tonoArista: e => como(e)?.tono, trazoArista: e => como(e)?.trazo, peso: e => (conNombre ? como(e)?.rotulo : undefined) });
	if (m.entran.length === 0) {
		return;
	}
	const { x1, x2, y2 } = zonaDe(m, ajustes);
	dibujarClave(l, m, x1, y2 + 30);
	dibujarBarras(l, m, l.estrecho ? x1 : x2 + 56, l.estrecho ? y2 + (m.dirigido ? 86 : 58) + altoDeBarras(l, m) : y2 + 6);
}

export function dibujarPila(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	if (m.orden.length + m.pila.length === 0) {
		return;
	}
	const { x1, x2, y2 } = zonaDe(m, ajustes);
	const orden = ['Orden de visita', m.orden.map(({ id, v }) => ({ id: enOrden(v), v, desde: `/${id}` }))];
	if (l.estrecho) {
		const titulo = m.pila.length > CABEN ? `Pila, los ${CABEN} de arriba` : 'Pila, desde la base';
		dibujarRenglones(l, x1, y2 + 30, [[titulo, m.pila.slice(-CABEN)], orden]);
		return;
	}
	dibujarRenglones(l, x1, y2 + 30, [orden]);
	dibujarEsperas(l, m, x2 + 100, y2 + 6);
}

// ---- El grafo -------------------------------------------------------------------

/** El grafo y, junto a cada vértice, cuándo se entró y cuándo se salió. */
function dibujarVertices(l, m, ajustes, opciones) {
	dibujarGrafo(l, m, ajustes, opciones);
	for (const id of m.entran) {
		const [x, y] = sitioDe(m.vertice(id), ajustes);
		l.rotulo(`momentos.${id}`, x, y + ladoLibre(m, id, ajustes) * 37, `${m.entrada[id]}–${m.salida[id] ?? '…'}`, { clase: 'mono' });
	}
}

/** Los momentos van debajo (1). Si por ahí baja una arista que los taparía, encima (−1). */
function ladoLibre(m, id, ajustes) {
	const [x, y] = sitioDe(m.vertice(id), ajustes);
	const vecinos = m.aristas.filter(e => e.de === id || e.a === id).map(e => sitioDe(m.vertice(e.de === id ? e.a : e.de), ajustes));
	const tapado = lado => vecinos.some(([vx, vy]) => (vy - y) * lado > 0 && Math.abs(vx - x) < 0.7 * Math.abs(vy - y));
	return tapado(1) && !tapado(-1) ? -1 : 1;
}

const sitioDe = (v, ajustes) => ajustes.posiciones?.[v.id] || [v.x, v.y];

/** Lo que ocupan los vértices. Los arcos no cuentan: lo de alrededor se movería con ellos. */
function zonaDe(m, ajustes) {
	const sitios = m.vertices.map(v => sitioDe(v, ajustes));
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y2: Math.max(...ys) + 44 };
}

// ---- Listas de letras -----------------------------------------------------------

const letrasDeEntrada = m => m.entran.map(v => ({ id: `entra.${v}`, v, desde: `/${v}` }));
const letrasDeSalida = m => m.salen.map(v => ({ id: enPila(v), v }));

/** Un renglón por lista: su nombre a la izquierda y las letras seguidas. */
function dibujarRenglones(l, x, y, renglones) {
	const margen = Math.max(...renglones.map(([titulo]) => medir(titulo, 14))) + 12;
	renglones.forEach(([titulo, letras], i) => {
		const cy = y + i * (LETRA + 8);
		l.rotulo(`titulo.${titulo}`, x, cy, titulo, { clase: 'titulo', ancla: 'inicio' });
		const cx = k => x + margen + (k + 0.5) * LETRA;
		if (letras.length === 0) {
			l.casilla(`${titulo}[0]`, cx(0), cy, { w: LETRA, h: LETRA, tono: 'vacio' });
		}
		letras.forEach((letra, k) => {
			const lados = letras.length === 1 ? 'todos' : k === 0 ? 'izq' : k === letras.length - 1 ? 'der' : 'ninguno';
			l.casilla(`${titulo}[${k}]`, cx(k), cy, { w: LETRA, h: LETRA, lados });
			l.valor(letra, cx(k), cy, { w: LETRA - 6, h: LETRA - 6 });
		});
	});
}

// ---- Las pilas ------------------------------------------------------------------

/** La base es fija y crece hacia arriba. El título va debajo, donde no estorba. */
function dibujarSuelo(l, x, base, ancho, titulo, notas, vacia) {
	l.linea('pila.suelo', x - 6, base, x + ancho + 6, base);
	l.rotulo('pila.titulo', x, base + 18, titulo, { clase: 'titulo', ancla: 'inicio' });
	notas.forEach((nota, i) => l.rotulo(`pila.nota${i}`, x, base + 37 + i * 18, nota, { ancla: 'inicio' }));
	if (vacia) {
		l.rotulo('pila.vacia', x + ancho / 2, base - 16, 'vacía');
	}
}

const alturaEn = (base, i, hueco = 4) => base - hueco - (i + 0.5) * MARCO.alto - i * hueco;

/** Un marco por vértice abierto: su letra y sus vecinos, apagados los ya mirados. */
function dibujarPilaDeLlamadas(l, m, x, base) {
	const masVecinos = Math.max(1, ...m.vertices.map(v => m.vecinos(v.id).length));
	const ancho = MARCO.vertice + masVecinos * MARCO.vecino + 6;
	dibujarSuelo(l, x, base, ancho, 'Pila de llamadas', ['Al lado, sus vecinos.', 'En gris, los ya mirados.'], m.pila.length === 0);
	m.pila.forEach(({ v, vecinos, mirados }, i) => {
		const y = alturaEn(base, i);
		l.casilla(`marco.${v}`, x + MARCO.vertice / 2, y, { w: MARCO.vertice, h: MARCO.alto, lados: 'izq' });
		l.casilla(`marco.${v}.vecinos`, x + (MARCO.vertice + ancho) / 2, y, { w: ancho - MARCO.vertice, h: MARCO.alto, lados: 'der' });
		l.valor({ id: enPila(v), v, desde: `/${v}` }, x + MARCO.vertice / 2, y, { w: 28, h: 26 });
		vecinos.forEach((vecino, k) => {
			const id = enMarco(v, vecino);
			l.valor({ id, v: vecino }, x + MARCO.vertice + 3 + (k + 0.5) * MARCO.vecino, y, { w: 22, h: 24, estado: l.estados.get(id) ?? (k < mirados ? 'descartado' : undefined) });
		});
	});
	const cima = m.pila.at(-1);
	if (cima) {
		l.puntero('cima', `marco.${cima.v}`, { fijo: true, lado: 'izq', texto: 'en marcha' });
	}
}

/** Los que esperan turno. Si no caben, los de más abajo se cuentan en una línea. */
function dibujarEsperas(l, m, x, base) {
	const ANCHO = 116;
	const altura = i => alturaEn(base, i, 12);
	const tapados = m.pila.length > CABEN ? m.pila.length - CABEN + 1 : 0;
	dibujarSuelo(l, x, base, ANCHO, 'Pila', ['Al lado, quién lo apiló.'], m.pila.length === 0);
	if (tapados) {
		l.rotulo('pila.tapados', x + ANCHO / 2, altura(0), `y ${tapados} más debajo`);
	}
	m.pila.slice(tapados).forEach(({ id, v, por }, i) => {
		l.ficha(id, x + ANCHO / 2, altura(i + (tapados ? 1 : 0)), {
			campos: [{ nombre: 'dato', texto: v, w: MARCO.vertice }, { nombre: 'por', texto: por ? `desde ${por}` : 'inicio', w: ANCHO - MARCO.vertice }], h: MARCO.alto, desde: `/${v}`
		});
	});
	const cima = m.pila.at(-1);
	if (cima) {
		l.puntero('cima', cima.id, { fijo: true, lado: 'izq' });
	}
}

// ---- Los tiempos ----------------------------------------------------------------

/** En el móvil, más bajas: así cabe todo con la letra más grande. */
const altoBarra = (l, m) => (l.estrecho || m.vertices.length > 8 ? 25 : 31);
/** Cuántos había abiertos al entrar en él: su piso en la pila. */
const pisoDe = (m, v) => m.entran.filter(u => m.entrada[u] < m.entrada[v] && (m.salida[u] ?? Infinity) > m.entrada[v]).length;
const altoDeBarras = (l, m) => m.masAlta * altoBarra(l, m);

/**
 * Una barra por vértice, desde que se entra hasta que se sale. Lo que hay encima
 * de una barra es lo que pasó mientras ese vértice seguía abierto.
 */
function dibujarBarras(l, m, x, base) {
	const momentos = m.vertices.length * 2;
	const paso = Math.max(17, Math.min(28, 380 / momentos));
	const alto = altoBarra(l, m);
	l.linea('tiempos.suelo', x - 4, base, x + momentos * paso + 4, base);
	for (let t = 1; t <= m.reloj; t++) {
		l.rotulo(`momento.${t}`, x + (t - 0.5) * paso, base + 13, t, { clase: 'mono' });
	}
	l.rotulo('tiempos.titulo', x, base + 34, 'Cuándo ha estado abierto cada uno', { clase: 'titulo', ancla: 'inicio' });
	for (const v of m.entran) {
		const [desde, hasta] = [m.entrada[v] - 1, m.salida[v] ?? m.reloj];
		l.casilla(`barra.${v}`, x + (desde + hasta) / 2 * paso, base - 3 - (pisoDe(m, v) + 0.5) * alto, {
			w: (hasta - desde) * paso - 3, h: alto - 4, texto: v, estado: l.estados.get(v)
		});
	}
}

// ---- Las clases de arista -------------------------------------------------------

/** Las de árbol ya se distinguen por el trazo grueso; las demás llevan su nombre. */
const TRAZOS = {
	arbol: {},
	atras: { tono: 'b', trazo: 'discontinuo', rotulo: 'atrás' },
	delante: { tono: 'a', rotulo: 'delante' },
	cruzada: { tono: 'd', trazo: 'punteado', rotulo: 'cruzada' }
};

/** Con muchas aristas cruzadas, los nombres se taparían unos a otros: queda el trazo. */
function cabenNombres(m, ajustes) {
	const medios = m.aristas.map(e => {
		const [p, q] = [e.de, e.a].map(id => sitioDe(m.vertice(id), ajustes));
		// La ida y la vuelta entre dos vértices son dos arcos: cada nombre va por su lado.
		const curva = m.aristas.some(otra => otra.de === e.a && otra.a === e.de) ? 0.2 : 0;
		return [(p[0] + q[0]) / 2 - (q[1] - p[1]) * curva, (p[1] + q[1]) / 2 + (q[0] - p[0]) * curva];
	});
	return medios.every(([x, y], i) => medios.slice(0, i).every(([u, v]) => Math.abs(x - u) > 66 || Math.abs(y - v) > 21));
}

/** Qué trazo lleva cada clase y cuántas hay ya. */
function dibujarClave(l, m, x, y) {
	const cuantas = m.cuantas();
	const clases = Object.keys(CLASES).filter(c => m.dirigido || c === 'arbol' || c === 'atras');
	clases.forEach((clase, i) => {
		const [cx, cy] = [x + (i % 2) * 180, y + Math.floor(i / 2) * 28];
		const [de, a] = [`clave.${clase}.de`, `clave.${clase}.a`];
		l.ancla(de, cx, cy);
		l.ancla(a, cx + 44, cy);
		l.arista(`clave.${clase}`, de, a, { flecha: m.dirigido, tono: TRAZOS[clase].tono, trazo: TRAZOS[clase].trazo, estado: clase === 'arbol' ? 'solucion' : undefined });
		l.rotulo(`clave.${clase}.nombre`, cx + 54, cy, `${CLASES[clase]}: ${cuantas[clase]}`, { ancla: 'inicio' });
	});
}
