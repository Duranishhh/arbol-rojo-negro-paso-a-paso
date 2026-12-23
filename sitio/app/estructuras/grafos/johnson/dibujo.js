import { mostrar } from '../../../nucleo/textos.js';
import { medir as medirTexto } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { AUXILIAR, deAuxiliar, enLista, enTabla } from './modelo.js';
import { cuentaDe, entreParentesis, escribirCamino, medir, pesoReal, sumaDe } from './caminos.js';

/** Todo lo que está en los pesos nuevos lleva este color: flechas, columna y casillas. */
const NUEVO = 'a';
const TRUCO = 'b';
const ALTO_AUXILIAR = 105;

/** El grafo y, al lado, lo que toca en cada fase: las flechas, las distancias o un camino. */
export function dibujar(l, m, ajustes) {
	const zona = ponerGrafo(l, m, ajustes);
	const panel = PANELES[m.fase];
	if (!panel) {
		return;
	}
	if (l.estrecho) {
		ponerDebajo(l, m, zona, panel);
		return;
	}
	const { alto } = panel.medidas(m);
	panel.dibujar(l, m, zona.x2 + 56, Math.max(zona.y1 - ALTO_AUXILIAR - 20, (zona.y1 - ALTO_AUXILIAR / 2 + zona.y2 - alto) / 2));
}

/** Para pantallas estrechas: de la tabla de distancias, solo la fila que se está llenando. */
export function dibujarConFila(l, m, ajustes) {
	const zona = ponerGrafo(l, m, ajustes);
	if (m.fase === 'distancias') {
		dibujarFila(l, m, (zona.x1 + zona.x2) / 2, zona.y2 + 68);
	}
	else if (m.fase === 'camino' || m.fase === 'truco') {
		ponerDebajo(l, m, zona, PANELES[m.fase]);
	}
}

function ponerDebajo(l, m, zona, panel) {
	panel.dibujar(l, m, Math.max(zona.x1, (zona.x1 + zona.x2 - panel.medidas(m).ancho) / 2), zona.y2 + 40);
}

// ---- El grafo -------------------------------------------------------------------

const sitioDe = (v, ajustes) => ajustes.posiciones?.[v.id] || [v.x, v.y];

/** Devuelve lo que ocupan los vértices, sin contar el auxiliar. */
function ponerGrafo(l, m, ajustes) {
	const deVerdad = ajustes.originales;
	dibujarGrafo(l, m, ajustes, {
		insigniaEn: v => esquinaLibre(m, v, ajustes),
		insignia: v => (m.potencial ? mostrar(m.potencial[v.id]) : undefined),
		peso: e => (deVerdad ? e.peso : pesoActual(m, e)),
		tonoArista: e => (deVerdad ? undefined : m.truco ? TRUCO : e.id in m.nuevos ? NUEVO : undefined)
	});
	const sitios = m.vertices.length > 0 ? m.vertices.map(v => sitioDe(v, ajustes)) : [[0, 0]];
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	const zona = { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y1: Math.min(...ys) - 24, y2: Math.max(...ys) + 24 };
	if (m.conAuxiliar) {
		ponerAuxiliar(l, m, ajustes, zona);
	}
	if (m.potencial) {
		l.rotulo('nota.potencial', (zona.x1 + zona.x2) / 2, zona.y2 + 20, 'El número junto a cada vértice es su potencial.');
	}
	return zona;
}

/** Grados hacia los que cae cada esquina. Falta la de arriba a la derecha: ahí van las marcas. */
const ESQUINAS = [['abajo-der', 45], ['abajo-izq', 135], ['arriba-izq', 225]];
/** Con esta separación en grados, el potencial ya no tapa la punta de una flecha. */
const SEPARACION = 28;

/** La primera esquina del vértice por la que no pasa ninguna flecha; si no hay, la más despejada. */
function esquinaLibre(m, v, ajustes) {
	const [x, y] = sitioDe(v, ajustes);
	const angulos = m.aristas.filter(e => e.de === v.id || e.a === v.id).map(e => {
		const [ox, oy] = sitioDe(m.vertice(e.de === v.id ? e.a : e.de), ajustes);
		return Math.atan2(oy - y, ox - x) * 180 / Math.PI;
	});
	const hueco = grados => Math.min(SEPARACION, ...angulos.map(a => Math.abs((a - grados + 540) % 360 - 180)));
	return ESQUINAS.reduce((mejor, otra) => (hueco(otra[1]) > hueco(mejor[1]) ? otra : mejor))[0];
}

const pesoActual = (m, e) => (m.truco ? e.peso + m.truco : m.nuevos[e.id] ?? e.peso);

/** Encima de todos, donde sus flechas estorben menos. */
function ponerAuxiliar(l, m, ajustes, zona) {
	const y = zona.y1 + 24 - ALTO_AUXILIAR;
	const x = sitioDespejado(m, ajustes, zona, y);
	l.nodo(AUXILIAR, x, y, { texto: AUXILIAR, forma: 'caja', tono: 'tinta' });
	l.rotulo('nota.auxiliar', x + 34, y - 6, 'sus flechas pesan 0', { ancla: 'inicio' });
	m.vertices.forEach(v => l.arista(deAuxiliar(v.id), AUXILIAR, v.id, { tono: 'tenue' }));
}

/** Prueba varios sitios y se queda con el que deja más lejos vértices y pesos. */
function sitioDespejado(m, ajustes, zona, y) {
	const centro = (zona.x1 + zona.x2) / 2;
	const sitios = Object.fromEntries(m.vertices.map(v => [v.id, sitioDe(v, ajustes)]));
	const pesos = m.aristas.map(e => [0, 1].map(i => (sitios[e.de][i] + sitios[e.a][i]) / 2));
	const estorbo = x => Math.min(60, ...m.vertices.flatMap(v => [
		...m.vertices.filter(u => u !== v).map(u => hastaElTrazo([x, y], sitios[v.id], sitios[u.id]) - 14),
		...pesos.map(p => hastaElTrazo([x, y], sitios[v.id], p))
	]));
	const candidatos = Array.from({ length: 13 }, (_, i) => centro + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 20);
	return candidatos.reduce((mejor, x) => (estorbo(x) > estorbo(mejor) + 2 ? x : mejor));
}

/** Distancia de un punto al segmento que une otros dos. */
function hastaElTrazo([x1, y1], [x2, y2], [px, py]) {
	const [dx, dy] = [x2 - x1, y2 - y1];
	const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
	return Math.hypot(x1 + t * dx - px, y1 + t * dy - py);
}

// ---- Tablas ---------------------------------------------------------------------

/**
 * Una tabla con su cabecera encima. columnas: [{ titulo, w }]. filas: [{ id, celdas }],
 * y cada celda es un texto o { texto, tono, estado }.
 */
function ponerTabla(l, nombre, x, y, columnas, filas, alto) {
	let borde = x;
	columnas.forEach(({ titulo, w }, c) => {
		const cx = borde + w / 2;
		borde += w;
		l.rotulo(`${nombre}.cab${c}`, cx, y + 8, titulo);
		filas.forEach(({ id, celdas }, f) => {
			const celda = typeof celdas[c] === 'object' ? celdas[c] : { texto: celdas[c] };
			l.casilla(c === 0 ? id : `${id}.${c}`, cx, y + 20 + (f + 0.5) * alto, { w, h: alto, lados: 'ninguno', tono: celda.texto === '' ? 'vacio' : 'normal', ...celda });
		});
	});
}

const anchoDe = columnas => columnas.reduce((suma, c) => suma + c.w, 0);

// ---- Las flechas y sus pesos ----------------------------------------------------

const MAX_FILAS = 14;
const FLECHAS = [{ titulo: 'flecha', w: 64 }, { titulo: 'peso', w: 46 }, { titulo: 'cuenta', w: 136 }, { titulo: 'nuevo', w: 50 }];
const altoFlechas = m => (m.aristas.length > 9 ? 25 : 29);
const bloques = m => Math.max(1, Math.ceil(m.aristas.length / MAX_FILAS));

function dibujarFlechas(l, m, x, y) {
	const flechas = m.flechas();
	if (flechas.length === 0) {
		l.rotulo('lista.vacia', x, y + 20, 'No hay flechas.', { ancla: 'inicio' });
		return;
	}
	for (let b = 0; b < bloques(m); b++) {
		const filas = flechas.slice(b * MAX_FILAS, (b + 1) * MAX_FILAS).map(e => ({ id: enLista(e), celdas: celdasDeFlecha(m, e) }));
		ponerTabla(l, `lista${b}`, x + b * (anchoDe(FLECHAS) + 24), y, FLECHAS, filas, altoFlechas(m));
	}
}

/** La cuenta es, primero, la del potencial que se mejora y, después, la del peso nuevo. */
function celdasDeFlecha(m, e) {
	const repesada = e.id in m.nuevos;
	const mejora = m.mirando === e.id;
	const cuenta = repesada ? cuentaDe(e.peso, m.potencial[e.de], m.potencial[e.a]) : mejora ? sumaDe(m.potencial[e.a] - e.peso, e.peso) : '';
	return [`${e.de} → ${e.a}`, e.peso, { texto: cuenta, mono: true, tono: cuenta ? 'normal' : 'vacio' }, repesada ? { texto: m.nuevos[e.id], tono: NUEVO } : ''];
}

// ---- Las distancias -------------------------------------------------------------

const medidaDeCasilla = m => (m.vertices.length > 8 ? [34, 27] : m.vertices.length > 6 ? [42, 34] : [50, 40]);

function dibujarDistancias(l, m, x, y) {
	const [w, h] = medidaDeCasilla(m);
	const [x0, y0] = [x + 26, y + 50];
	const conEsquina = m.hayPotenciales() && w > 42;
	l.rotulo('tabla.titulo', x, y + 8, 'Distancias: desde (fila), hasta (columna)', { clase: 'titulo', ancla: 'inicio' });
	m.vertices.forEach((v, i) => {
		l.rotulo(`tabla.columna.${v.id}`, x0 + (i + 0.5) * w, y0 - 13, v.id, { clase: 'fuerte' });
		l.rotulo(`tabla.fila.${v.id}`, x0 - 15, y0 + (i + 0.5) * h, v.id, { clase: 'fuerte' });
		m.vertices.forEach((u, c) => {
			l.casilla(enTabla(v.id, u.id), x0 + (c + 0.5) * w, y0 + (i + 0.5) * h, { w, h, lados: 'ninguno', ...celdaDeDistancia(m, v.id, u.id, conEsquina) });
		});
	});
	const fila = m.vertices.findIndex(v => v.id === m.origen);
	if (fila >= 0) {
		const ancho = m.vertices.length * w;
		l.valor({ id: 'tabla.marco', v: '' }, x0 + ancho / 2, y0 + (fila + 0.5) * h, { w: ancho, h, tono: 'marco', estado: 'activo' });
	}
	if (m.hayPotenciales()) {
		ponerClave(l, m, x0, y0 + m.vertices.length * h + 18, conEsquina);
	}
}

/** La fila del origen actual, suelta. */
function dibujarFila(l, m, centro, y) {
	const { origen } = m;
	if (!origen) {
		l.rotulo('fila.aviso', centro, y - 8, 'La tabla entera está en la vista «Grafo y tablas».');
		return;
	}
	const w = Math.min(50, 400 / m.vertices.length);
	const x = i => centro + 26 + (i - (m.vertices.length - 1) / 2) * w;
	l.rotulo('fila.titulo', x(0) - w / 2 - 10, y, `Desde ${origen}`, { clase: 'titulo', ancla: 'fin' });
	m.vertices.forEach((u, i) => {
		l.casilla(enTabla(origen, u.id), x(i), y, { w, h: 34, lados: 'ninguno', indice: u.id, ladoIndice: 'arriba', ...celdaDeDistancia(m, origen, u.id, m.hayPotenciales() && w > 42) });
	});
}

/** Qué quiere decir el color y, cuando ya hay filas corregidas, el número de la esquina. */
function ponerClave(l, m, x, y, conEsquina) {
	if (m.completo) {
		l.rotulo('clave.esquina', x, y, conEsquina ? 'En la esquina, con los pesos nuevos.' : 'Con los pesos de verdad.', { ancla: 'inicio' });
		return;
	}
	l.casilla('clave.nuevo', x + 8, y, { w: 16, h: 16, tono: NUEVO });
	l.rotulo('clave.texto', x + 24, y, conEsquina ? 'con los pesos nuevos; luego, en la esquina' : 'con los pesos nuevos', { ancla: 'inicio' });
}

/** Mientras la fila está en los pesos nuevos lleva su color. Después, el número pasa a la esquina. */
function celdaDeDistancia(m, de, a, conEsquina) {
	if (!m.filas[de]) {
		return { tono: 'vacio' };
	}
	const nuevo = m.filas[de][a]?.nuevo ?? Infinity;
	if (!m.corregidas.includes(de)) {
		return { texto: nuevo, tono: NUEVO };
	}
	return { texto: m.distancia(de, a), esquina: conEsquina && nuevo !== Infinity ? nuevo : undefined };
}

// ---- Un camino, con los dos pesos -----------------------------------------------

const CAMINO = [{ titulo: 'flecha', w: 64 }, { titulo: 'peso', w: 46 }, { titulo: 'al salir', w: 66 }, { titulo: 'al llegar', w: 66 }, { titulo: 'nuevo', w: 50 }];
const ALTO_CAMINO = 29;

function dibujarCamino(l, m, x, y) {
	if (m.otro.length > 0) {
		dibujarComparacion(l, m, x, y);
		return;
	}
	const ultima = m.camino.length - 1;
	const filas = m.camino.map((e, i) => ({
		id: enLista(e),
		celdas: [
			`${e.de} → ${e.a}`, e.peso,
			{ texto: `+ ${entreParentesis(m.potencial[e.de])}`, estado: m.anulados && i > 0 ? 'descartado' : undefined },
			{ texto: `− ${entreParentesis(m.potencial[e.a])}`, estado: m.anulados && i < ultima ? 'descartado' : undefined },
			{ texto: m.nuevos[e.id], tono: NUEVO }
		]
	}));
	filas.push({ id: 'fila.total', celdas: ['suma', medir(m.camino, pesoReal), '', '', { texto: medir(m.camino, e => m.nuevos[e.id]), tono: NUEVO }] });
	ponerTabla(l, 'camino', x, y, CAMINO, filas, ALTO_CAMINO);
}

// ---- Dos caminos frente a frente ------------------------------------------------

const columnasDeComparar = m => {
	const largo = Math.max(...[m.camino, m.otro].filter(c => c.length > 0).map(c => medirTexto(escribirCamino(c))), 60);
	return [{ titulo: 'camino', w: Math.ceil(largo) + 28 }, { titulo: 'de verdad', w: 72 }, { titulo: m.truco ? `sumando ${m.truco}` : 'nuevo', w: 86 }];
};

function dibujarComparacion(l, m, x, y) {
	const pesoCambiado = e => (m.truco ? e.peso + m.truco : m.nuevos[e.id]);
	const filas = [['fila.camino', m.camino], ['fila.otro', m.otro]].filter(([, camino]) => camino.length > 0).map(([id, camino]) => ({
		id, celdas: [escribirCamino(camino), medir(camino, pesoReal), { texto: medir(camino, pesoCambiado), tono: m.truco ? TRUCO : NUEVO }]
	}));
	if (filas.length > 0) {
		ponerTabla(l, 'comparar', x, y, columnasDeComparar(m), filas, 34);
	}
}

// ---- Qué va al lado en cada fase ------------------------------------------------

const PANELES = {
	flechas: {
		dibujar: dibujarFlechas,
		medidas: m => ({ ancho: bloques(m) * (anchoDe(FLECHAS) + 24) - 24, alto: 20 + Math.min(MAX_FILAS, m.aristas.length) * altoFlechas(m) })
	},
	distancias: {
		dibujar: dibujarDistancias,
		medidas: m => { const [w, h] = medidaDeCasilla(m); return { ancho: 26 + m.vertices.length * w, alto: 76 + m.vertices.length * h }; }
	},
	camino: {
		dibujar: dibujarCamino,
		medidas: m => ({ ancho: m.otro.length > 0 ? anchoDe(columnasDeComparar(m)) : anchoDe(CAMINO), alto: 20 + (m.camino.length + 1) * ALTO_CAMINO })
	},
	truco: {
		dibujar: dibujarComparacion,
		medidas: m => ({ ancho: anchoDe(columnasDeComparar(m)), alto: 88 })
	}
};
