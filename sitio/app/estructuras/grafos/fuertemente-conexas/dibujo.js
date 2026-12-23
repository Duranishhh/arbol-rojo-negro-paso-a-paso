import { anchoNodo } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { aMedias, enPila } from './modelo.js';

const LETRA = 30;
const MARGEN = 76;

// ---- Las dos vistas -------------------------------------------------------------

export function dibujarKosaraju(l, m, ajustes) {
	ponerGrafo(l, m, ajustes);
	ponerAlrededor(l, m, ajustes, { filas: m.pila.map(v => ({ v, campos: [v], desde: aMedias(v) })), columnas: [], ancho: 46, conMedias: m.abiertos.length > 0 });
}

export function dibujarTarjan(l, m, ajustes) {
	ponerGrafo(l, m, ajustes, { insignia: v => (v.id in m.numero ? `${m.numero[v.id]}/${m.alcance[v.id]}` : undefined) });
	const filas = m.pila.map(v => ({ v, campos: [v, m.numero[v], m.alcance[v]], desde: v }));
	ponerAlrededor(l, m, ajustes, { filas, columnas: ['número', 'alcance'], ancho: 150, conMedias: m.pila.length > 0 });
}

/** Dentro de un grupo, las flechas también llevan su color. */
function ponerGrafo(l, m, ajustes, opciones = {}) {
	const tono = id => m.grupoDe(id)?.tono;
	const visto = m.girado ? { ...m, aristas: m.aristas.map(e => ({ ...e, de: e.a, a: e.de })) } : m;
	dibujarGrafo(l, visto, ajustes, {
		tono: v => tono(v.id),
		tonoArista: e => (m.grupoDe(e.de) && m.grupoDe(e.de) === m.grupoDe(e.a) && tono(e.de) !== 'negro' ? tono(e.de) : undefined),
		...opciones
	});
}

/** Debajo, quién está a medias y los grupos. A la derecha, la pila. */
function ponerAlrededor(l, m, ajustes, pila) {
	const { x1, x2, y2 } = zonaDe(m, ajustes);
	if (pila.conMedias) {
		ponerLetras(l, 'A medias', x1, y2 + 36, m.abiertos.map(v => ({ id: aMedias(v), v, desde: `/${v}` })));
	}
	if (m.abiertos.length + m.pila.length > 0) {
		if (l.estrecho) {
			ponerLetras(l, 'Pila', x1, y2 + 74, pila.filas.map(({ v, desde }) => ({ id: enPila(v), v, desde: `/${desde}` })));
			// Tumbada, la cima queda a la derecha: hay que decirlo.
			l.rotulo('pila.cima', x1 + MARGEN + Math.max(1, m.pila.length) * LETRA + 8, y2 + 74, '← arriba', { ancla: 'inicio' });
		}
		else {
			ponerPila(l, pila, x2 + 64, y2 + 46);
		}
	}
	ponerGrupos(l, m, x1, y2 + (l.estrecho ? 128 : 108));
}

/** Lo que ocupan los vértices. Los arcos no cuentan: lo de alrededor se movería con ellos. */
function zonaDe(m, ajustes) {
	if (m.vertices.length === 0) {
		return { x1: -150, x2: 150, y2: 30 };
	}
	const sitios = m.vertices.map(v => ajustes.posiciones?.[v.id] || [v.x, v.y]);
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y2: Math.max(...ys) + 24 };
}

// ---- A medias -------------------------------------------------------------------

function ponerLetras(l, titulo, x, y, letras) {
	l.rotulo(`titulo.${titulo}`, x, y, titulo, { clase: 'titulo', ancla: 'inicio' });
	const cx = i => x + MARGEN + (i + 0.5) * LETRA;
	if (letras.length === 0) {
		l.casilla(`${titulo}[0]`, cx(0), y, { w: LETRA, h: LETRA, tono: 'vacio' });
	}
	letras.forEach((letra, i) => {
		const lados = letras.length === 1 ? 'todos' : i === 0 ? 'izq' : i === letras.length - 1 ? 'der' : 'ninguno';
		l.casilla(`${titulo}[${i}]`, cx(i), y, { w: LETRA, h: LETRA, lados });
		l.valor(letra, cx(i), y, { w: LETRA - 6, h: LETRA - 6 });
	});
}

// ---- La pila --------------------------------------------------------------------

const FILA = 27;

/** La base es fija y crece hacia arriba. filas: [{ v, campos, desde }], de la base a la cima. */
function ponerPila(l, { filas, columnas, ancho }, x, base) {
	const letra = 46;
	const resto = columnas.length > 0 ? (ancho - letra) / columnas.length : 0;
	l.linea('pila.suelo', x - 6, base, x + ancho + 6, base);
	l.rotulo('pila.titulo', x + letra / 2, base + 16, 'Pila', { clase: 'titulo' });
	columnas.forEach((columna, i) => l.rotulo(`pila.${columna}`, x + letra + (i + 0.5) * resto, base + 16, columna));
	filas.forEach(({ v, campos, desde }, i) => {
		l.ficha(enPila(v), x + ancho / 2, base - 4 - (i + 0.5) * FILA, {
			campos: campos.map((texto, k) => ({ nombre: 'dato', texto, w: k === 0 ? letra : resto })), h: FILA - 4, desde: `/${desde}`
		});
	});
}

// ---- Los grupos -----------------------------------------------------------------

const ALTO = 38;

/** Uno por cápsula, en el orden en que se forman. Al final, con las flechas que los unen. */
function ponerGrupos(l, m, x, y) {
	if (m.grupos.length === 0) {
		return;
	}
	l.rotulo('titulo.grupos', x, y, 'Grupos', { clase: 'titulo', ancla: 'inicio' });
	const anchos = m.grupos.map(g => anchoNodo(g.miembros.join(' '), ALTO));
	const hueco = m.grupos.length > 5 ? 26 : 42;
	let borde = x + MARGEN;
	const centros = {};
	m.grupos.forEach((g, i) => {
		centros[g.id] = borde + anchos[i] / 2;
		l.nodo(g.id, centros[g.id], y, { texto: g.miembros.join(' '), tono: g.tono, w: anchos[i], h: ALTO, desde: g.miembros[0] });
		borde += anchos[i] + hueco;
	});
	if (m.resumido) {
		ponerPuentes(l, m, centros);
	}
}

/** Los vecinos se unen en recto; los que se saltan a alguno, con arcos por encima y por debajo. */
function ponerPuentes(l, m, centros) {
	const orden = m.grupos.map(g => g.id);
	let arcos = 0;
	for (const { id, de, a } of m.puentes()) {
		const salto = Math.abs(orden.indexOf(a) - orden.indexOf(de));
		if (salto === 1) {
			l.arista(id, de, a, {});
			continue;
		}
		const largo = centros[a] - centros[de];
		const alto = Math.min(66, 22 + 12 * salto);
		l.arista(id, de, a, { ruta: 'arco', curva: (arcos++ % 2 ? 1 : -1) * alto / largo });
	}
}
