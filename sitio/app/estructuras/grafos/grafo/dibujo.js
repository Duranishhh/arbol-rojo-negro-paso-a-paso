// El mismo grafo dos veces: a la izquierda, el dibujo; a la derecha, lo que se
// guarda en memoria. La parte derecha empieza siempre en el mismo sitio, para que
// al crecer no se mueva nada más. En una pantalla estrecha va debajo.

import { dibujarGrafo } from '../../_comun/grafo.js';

const BORDE = 172;
const TITULO = -147;
const ARRIBA = -98;
const DESTINOS = ARRIBA + 125;
const ABAJO = 95;
const RADIO = 22;
const HUECO = 50;

/**
 * Dibuja el grafo y le pide a pintar(x0) que ponga los datos a partir de x0.
 * Con soloDatos no hay grafo: en una pantalla pequeña se lee mejor.
 * yVacio: a qué altura se avisa de que no hay vértices, si arriba estorba.
 */
function componer(l, m, ajustes, titulo, pintar, opciones = {}) {
	const conDibujo = !ajustes.soloDatos;
	if (conDibujo) {
		dibujarIzquierda(l, m, ajustes, opciones);
	}
	const delGrafo = new Set(l.piezas.values());
	const [derecha, abajo] = limitesDelDibujo(m, ajustes);
	const x0 = !conDibujo ? 0 : l.estrecho ? -BORDE : derecha + HUECO;
	l.rotulo('titulo:datos', x0, TITULO, titulo, { clase: 'titulo', ancla: 'inicio' });
	if (m.vertices.length === 0) {
		l.rotulo('sin', x0, opciones.yVacio ?? ARRIBA, 'Sin vértices no hay nada que guardar.', { ancla: 'inicio' });
	}
	pintar(x0);
	if (conDibujo && l.estrecho) {
		bajar([...l.piezas.values()].filter(p => !delGrafo.has(p)), abajo + HUECO - TITULO);
	}
}

function dibujarIzquierda(l, m, ajustes, opciones) {
	if (!l.estrecho) {
		l.rotulo('titulo:grafo', -BORDE, TITULO, 'Dibujo', { clase: 'titulo', ancla: 'inicio' });
	}
	dibujarGrafo(l, m, ajustes, opciones);
	// Con menos curva, las de ida y vuelta no se juntan en el centro del dibujo.
	for (const pieza of l.piezas.values()) {
		if (pieza.ruta === 'arco') {
			pieza.curva *= 0.6;
		}
	}
}

/** Hasta dónde llega el grafo por la derecha y por abajo, aunque se haya arrastrado. */
function limitesDelDibujo(m, ajustes) {
	const sitios = m.vertices.map(v => ajustes.posiciones?.[v.id] || [v.x, v.y]);
	return [Math.max(BORDE, ...sitios.map(([x]) => x + RADIO)), Math.max(ABAJO, ...sitios.map(([, y]) => y)) + RADIO];
}

function bajar(piezas, cuanto) {
	for (const pieza of piezas) {
		if (pieza.y !== undefined) {
			pieza.y += cuanto;
		}
	}
}

/** Las dos formas de ver una variante. */
export const vistasDe = dibujar => ({
	juntos: { titulo: 'Dibujo y datos', dibujar },
	datos: { titulo: 'Solo los datos', dibujar: (l, m, ajustes) => dibujar(l, m, { ...ajustes, soloDatos: true }) }
});

/** Letra de cabecera. Es una pieza con id propio para poder señalarla y verla moverse. */
function cabecera(l, id, letra, x, y) {
	l.valor({ id, v: letra }, x, y, { w: 26, h: 26 });
}

/** Marco alrededor de unas casillas: «esto es lo que se está leyendo». */
function marco(l, id, x, y, w, h, estado = 'activo') {
	l.valor({ id, v: '' }, x + w / 2, y + h / 2, { w, h, tono: 'marco', estado });
}

/**
 * Una tabla de ceros y marcas con sus cabeceras. mira: fila y columna que se
 * están leyendo. gris(f, c): casillas que siempre valen 0.
 */
function tabla(l, x0, { filas, columnas, marca, gris = () => false, mira, w, h }) {
	const y0 = ARRIBA;
	const [ancho, alto] = [columnas.length * w, filas.length * h];
	filas.forEach((id, i) => cabecera(l, `fila:${id}`, id, x0 - 17, y0 + (i + 0.5) * h));
	columnas.forEach((id, i) => cabecera(l, `col:${id}`, id, x0 + (i + 0.5) * w, y0 - 16));
	const celda = (f, c) => (marca(f, c) ? { dato: marca(f, c), tono: 'a' } : { texto: '0', tono: gris(f, c) && !l.estados.has(`m[${f},${c}]`) ? 'vacio' : 'normal' });
	l.matriz('m', filas.length, columnas.length, celda, { x: x0 + ancho / 2, y: y0 + alto / 2, w, h, mono: true });

	const marcoFila = (nombre, i, estado) => ancho > 0 && marco(l, nombre, x0, y0 + i * h, ancho, h, estado);
	const marcoColumna = (nombre, i, estado) => marco(l, nombre, x0 + i * w, y0, w, alto, estado);
	// Lo que entra o sobra se enmarca entero, en vez de señalar casilla por casilla.
	const deUnaVez = id => ['nuevo', 'borrar'].find(estado => l.estados.get(id) === estado);
	filas.forEach((id, i) => deUnaVez(`fila:${id}`) && marcoFila(`marco:fila:${id}`, i, deUnaVez(`fila:${id}`)));
	columnas.forEach((id, i) => deUnaVez(`col:${id}`) && marcoColumna(`marco:col:${id}`, i, deUnaVez(`col:${id}`)));
	if (mira.fila !== null) {
		marcoFila('marco:fila', filas.indexOf(mira.fila));
	}
	if (mira.columna !== null) {
		marcoColumna('marco:columna', columnas.indexOf(mira.columna));
	}
	return y0 + alto + 20;
}

export function dibujarMatriz(l, m, ajustes) {
	componer(l, m, ajustes, 'Matriz de adyacencia', x0 => {
		const abajo = tabla(l, x0 + 30, { filas: m.nombres, columnas: m.nombres, marca: (f, c) => m.celdas[f][c], gris: (f, c) => f === c, mira: m.mira, w: 34, h: 34 });
		if (m.nombres.length > 0) {
			l.rotulo('nota', x0, abajo, m.dirigido ? 'Fila: de dónde sale. Columna: adónde llega.' : 'En gris, cada vértice consigo mismo.', { ancla: 'inicio' });
		}
	});
}

export function dibujarIncidencia(l, m, ajustes) {
	componer(l, m, ajustes, 'Matriz de incidencia', x0 => {
		const abajo = tabla(l, x0 + 30, { filas: m.nombres, columnas: m.columnas.map(c => c.v), marca: (f, c) => m.columnas[c].marcas[f], mira: m.mira, w: 36, h: 34 });
		if (m.dirigido && m.columnas.length > 0) {
			l.rotulo('nota', x0, abajo, 'En −1 sale la arista; en +1 llega.', { ancla: 'inicio' });
		}
	}, { peso: e => e.nombre });
}

export function dibujarAristas(l, m, ajustes) {
	componer(l, m, ajustes, 'Vértices', x0 => {
		const x1 = x0 + 110;
		const [ancho, h] = [104, 28];
		const y = i => ARRIBA + (i + 0.5) * h;
		m.nombres.forEach((dato, i) => {
			l.casilla(`v[${i}]`, x0 + 20, y(i), { w: 40, h, lados: 'ninguno' });
			l.valor(dato, x0 + 20, y(i), { w: 30, h: h - 6 });
		});
		l.rotulo('titulo:tabla', x1, TITULO, 'Tabla de aristas', { clase: 'titulo', ancla: 'inicio' });
		// Cada fila es una sola casilla con sus dos extremos dentro.
		m.filas.forEach((fila, i) => {
			const x = x1 + 24 + ancho / 2;
			l.casilla(`t[${i}]`, x, y(i), { w: ancho, h, indice: i, ladoIndice: 'izq', lados: 'ninguno', texto: m.dirigido ? '→' : '–' });
			l.valor(fila.de, x - 30, y(i), { w: 26, h: h - 6 });
			l.valor(fila.a, x + 30, y(i), { w: 26, h: h - 6 });
		});
	});
}

export function dibujarListas(l, m, ajustes) {
	const [ancho, alto, salto, hueco] = [54, 30, 46, 26];
	const poner = (id, letra, enlace, x, y, tono) => l.ficha(id, x, y, { campos: [{ nombre: 'dato', texto: letra, w: 32 }, { nombre: 'sig', enlace: true, nulo: !enlace, w: 22 }], h: alto, tono });
	const recto = { puerto: 'sig', puertoFin: 'izq' };
	componer(l, m, ajustes, 'Listas de vecinos', x0 => m.cabeceras.forEach((cab, i) => {
		const y = ARRIBA + alto / 2 + i * salto;
		const suelto = m.suelto?.en === cab.v ? [m.suelto.nodo] : [];
		const nodos = [...suelto, ...m.nodosDe(cab.v)];
		poner(`cab:${cab.v}`, cab.v, cab.primero, x0 + ancho / 2, y, 'a');
		nodos.forEach((n, k) => poner(n.id, n.v, n.sig, x0 + (k + 1.5) * ancho + (k + 1) * hueco + 8, y));
		if (cab.primero) {
			// Mientras hay un nodo suelto delante, el enlace de la cabecera pasa por encima.
			const encima = { puerto: 'sig', puertoFin: 'arriba', ruta: 'sobre', desvio: -22 };
			l.arista(`cab:${cab.v}.sig`, `cab:${cab.v}`, cab.primero.id, suelto.length ? encima : recto);
		}
		nodos.filter(n => n.sig).forEach(n => l.arista(`${n.id}.sig`, n.id, n.sig.id, recto));
	}));
}

export function dibujarCompacta(l, m, ajustes) {
	componer(l, m, ajustes, 'Comienzos', x0 => pintarArreglos(l, m, x0), { yVacio: DESTINOS });
}

function pintarArreglos(l, m, x0) {
	const [w, h] = [31, 34];
	const x = i => x0 + (i + 0.5) * w;
	const fila = (nombre, datos, equis, y, indices) => datos.forEach((dato, i) => {
		l.casilla(`${nombre}[${i}]`, equis(i), y, { w, h, tono: dato ? 'normal' : 'vacio', indice: indices ? i : undefined, lados: 'ninguno' });
		if (dato) {
			l.valor(dato, equis(i), y, { w: w - 6, h: h - 8 });
		}
	});
	const [yComienzos, yDestinos] = [ARRIBA + 17, DESTINOS];
	m.nombres.forEach((id, i) => cabecera(l, `com:${id}`, id, x(i), ARRIBA - 16));
	l.rotulo('com:final', x(m.nombres.length), ARRIBA - 16, 'final');
	fila('c', m.comienzos, x, yComienzos, false);

	l.rotulo('titulo:destinos', x0, yDestinos - 34, 'Destinos', { clase: 'titulo', ancla: 'inicio' });
	fila('d', m.destinos, x, yDestinos, true);
	dibujarTramos(l, m, x, w, yDestinos + 44);
	if (m.leyendo !== null) {
		dibujarLectura(l, m, x, w, h, yDestinos);
	}

	if (m.apoyo) {
		const xApoyo = i => x(i + m.nombres.length + 1) + 34;
		l.rotulo('titulo:apoyo', xApoyo(0) - w / 2, TITULO, m.apoyo.titulo, { clase: 'titulo', ancla: 'inicio' });
		m.nombres.forEach((id, i) => cabecera(l, `apoyo:${id}`, id, xApoyo(i), ARRIBA - 16));
		fila('s', m.apoyo.valores, xApoyo, yComienzos, false);
	}
}

/** Un corchete con el nombre del vértice debajo de cada tramo que no esté vacío. */
function dibujarTramos(l, m, x, w, y) {
	m.nombres.forEach((id, k) => {
		const [ini, fin] = [m.comienzos[k]?.v, m.comienzos[k + 1]?.v];
		if (fin > ini) {
			l.tramo(`tramo:${id}`, x(ini) - w / 2 + 3, x(fin - 1) + w / 2 - 3, y, id, { lado: 'abajo' });
		}
	});
}

/** Los dos comienzos que se miran, con una flecha hasta el borde del tramo que delimitan. */
function dibujarLectura(l, m, x, w, h, y) {
	const k = m.nombres.indexOf(m.leyendo);
	const [ini, fin] = m.tramo(m.leyendo);
	[[k, ini], [k + 1, fin]].forEach(([casilla, posicion]) => {
		l.ancla(`borde:${casilla}`, x(posicion) - w / 2, y - h / 2);
		l.arista(`c[${casilla}].tramo`, `c[${casilla}]`, `borde:${casilla}`, { puerto: 'abajo', estado: 'activo' });
	});
	if (fin > ini) {
		marco(l, 'marco:tramo', x(ini) - w / 2, y - h / 2, (fin - ini) * w, h);
	}
}
