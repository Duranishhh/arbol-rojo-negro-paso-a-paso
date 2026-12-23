import { medir } from '../../../vista/medidas.js';
import { hojasDe } from './modelo.js';

const ANCHO = 44;
const ENTRE_ARBOLES = 26;
/** Donde acaban los renglones de lo que va a la derecha del árbol. */
const ANCHO_LADO = 350;
const ANCHO_MOVIL = 400;

/** El árbol a la izquierda; a la derecha, el texto (o los bits) y la tabla de códigos. */
export function dibujarTodo(l, m) {
	dibujarArboles(l, m);
	if (l.estrecho) {
		dibujarTira(l, m, { donde: 'arriba' });
		dibujarTabla(l, m);
		return;
	}
	l.grupo('lado', null, lado => {
		dibujarTira(lado, m);
		dibujarTabla(lado, m);
	}, { donde: 'derecha', alinear: 'inicio', separacion: 54, mismosIds: true });
}

/** Sin tabla: cada código se lee debajo de su letra. Antes de que haya árboles se ve la cuenta. */
export function dibujarSoloArbol(l, m) {
	if (m.arboles.length > 0 || m.tabla.length === 0) {
		dibujarArboles(l, m, { codigos: true });
	}
	else {
		dibujarTabla(l, m);
	}
	dibujarTira(l, m, { donde: 'arriba' });
}

// ---- Los árboles --------------------------------------------------------------

/** Las raíces van en fila. Las que esperan están dentro de la banda; las que se unen, fuera. */
function dibujarArboles(l, m, { codigos = false } = {}) {
	// El sitio no cambia mientras los árboles se juntan: así lo de al lado no se mueve.
	const cuantas = Math.max(5, m.tabla.length);
	l.reserva('sitio', 0, -8, cuantas * (ANCHO + ENTRE_ARBOLES), 86);
	if (m.arboles.length === 0) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const sitios = colocar(l, m, codigos);
	m.arboles.forEach(raiz => completar(l, raiz, sitios, m.rotulado));
	if (codigos) {
		m.arboles.flatMap(hojasDe).forEach(hoja => ponerCodigo(l, sitios.get(hoja.id), m.filaDe(hoja.letra)));
	}
	if (m.cola.length > 0) {
		dibujarBanda(l, m.cola.map(n => sitios.get(n.id)));
	}
}

/** Pone los nodos y devuelve dónde ha quedado cada uno. */
function colocar(l, m, codigos) {
	const opciones = {
		nivel: m.tabla.length > 5 ? 70 : codigos ? 88 : 78, separacion: 18, separacionArboles: ENTRE_ARBOLES,
		texto: n => (n.letra ? '' : n.v), forma: n => (n.letra ? 'caja' : 'circulo'), tono: n => (n.letra ? 'a' : undefined)
	};
	// Se mide el conjunto en un lápiz aparte para poder centrarlo.
	const prueba = new l.constructor();
	prueba.bosque(m.arboles, opciones);
	const caja = prueba.limites();
	l.bosque(m.arboles, { ...opciones, x: -(caja.x1 + caja.x2) / 2 });
	return new Map([...l.piezas.values()].filter(p => p.tipo === 'nodo').map(p => [p.id, p]));
}

/** Lo que el lápiz no pone solo: la letra y el peso de cada hoja, y el bit de cada enlace. */
function completar(l, n, sitios, conBits) {
	const { x, y } = sitios.get(n.id);
	if (n.letra) {
		l.valor({ id: `letra-${n.id}`, v: n.letra, desde: `/tira/${n.origen}` }, x, y - 10, { w: 30, h: 20 });
		l.valor({ id: `peso-${n.id}`, v: n.v }, x, y + 10, { w: 28, h: 17, tono: 'vacio' });
		return;
	}
	[['izq', '0', -1], ['der', '1', 1]].forEach(([lado, bit, haciaFuera]) => {
		const hijo = sitios.get(n[lado].id);
		if (conBits) {
			l.rotulo(`bit-${n.id}.${lado}`, (x + hijo.x) / 2 + haciaFuera * 11, (y + hijo.y) / 2 - 2, bit, { estado: l.estados.get(`${n.id}.${lado}`) });
		}
		completar(l, n[lado], sitios, conBits);
	});
}

/** El código va en una etiqueta pegada a su letra, para no confundirlo con los bits de los enlaces. */
function ponerCodigo(l, { x, y }, { letra, codigo }) {
	if (codigo) {
		l.valor({ id: `codigo-${letra}`, v: codigo }, x, y + 34, { w: Math.ceil(medir(codigo)) + 10, h: 20, tono: 'neutro' });
	}
}

function dibujarBanda(l, raices) {
	const x1 = Math.min(...raices.map(p => p.x - p.w / 2)) - 11;
	const x2 = Math.max(...raices.map(p => p.x + p.w / 2)) + 11;
	l.region('espera', (x1 + x2) / 2, 0, x2 - x1, 66, { tono: 'vacio' });
	l.rotulo('espera.titulo', x1, -44, 'En espera', { ancla: 'inicio' });
}

// ---- La tabla -----------------------------------------------------------------

const COLUMNAS = [
	['Letra', 50, fila => fila.letra],
	['Veces', 56, fila => fila.veces],
	['Código', 86, fila => fila.codigo],
	['Bits', 50, fila => fila.bits]
];
const ALTO_FILA = 30;

function dibujarTabla(l, m) {
	l.grupo('tabla', null, g => ponerFilas(g, m), { donde: 'abajo', alinear: l.estrecho ? 'centro' : 'inicio', separacion: 30 });
}

function ponerFilas(l, m) {
	const filas = m.tabla.length ? m.tabla : [{ letra: '' }, { letra: '' }, { letra: '' }];
	let x = 0;
	COLUMNAS.forEach(([titulo, w, dato], c) => {
		x += w / 2;
		l.rotulo(`columna-${c}`, x, 0, titulo);
		filas.forEach((fila, f) => {
			const texto = dato(fila) ?? undefined;
			l.casilla(`tabla[${f},${c}]`, x, 26 + f * ALTO_FILA, {
				w, h: ALTO_FILA, lados: 'ninguno', texto, tono: !fila.letra || texto === undefined ? 'vacio' : c === 0 ? 'a' : 'normal'
			});
		});
		x += w / 2;
	});
	if (filas[0].bits) {
		const [w, y] = [COLUMNAS.at(-1)[1], 26 + filas.length * ALTO_FILA + 6];
		l.rotulo('total.nombre', x - w - 8, y, m.codificando || m.bits ? 'Con el texto del árbol' : 'En total', { ancla: 'fin' });
		l.casilla('total', x - w / 2, y, { w, h: ALTO_FILA, texto: filas.reduce((suma, fila) => suma + fila.bits, 0) });
	}
}

// ---- El texto o los bits ------------------------------------------------------

function dibujarTira(l, m, opciones) {
	const titulo = m.bits ? 'Los bits que llegan' : m.codificando ? 'El mensaje y sus bits' : 'El texto';
	l.grupo('tira', titulo, g => (m.bits ? ponerBits(g, m) : ponerLetras(g, m)), opciones);
}

/** Cada letra en su casilla y, al codificar, sus bits justo debajo. */
function ponerLetras(l, m) {
	const letras = m.letras.length ? m.letras : Array.from({ length: 6 }, (_, i) => ({ id: `hueco-${i}`, v: '' }));
	const tope = l.estrecho ? ANCHO_MOVIL : ANCHO_LADO;
	const alto = m.codificando ? 78 : 40;
	let x = 0;
	let y = 0;
	for (const letra of letras) {
		const w = Math.max(30, m.codificando && letra.codigo ? Math.ceil(medir(letra.codigo)) + 14 : 0);
		if (x + w > tope) {
			x = 0;
			y += alto;
		}
		l.casilla(letra.id, x + w / 2, y, { w, h: 32, lados: 'ninguno', texto: letra.v, tono: letra.v ? (m.codificando ? 'a' : 'normal') : 'vacio' });
		if (m.codificando) {
			l.casilla(`bits-${letra.id}`, x + w / 2, y + 32, { w, h: 32, lados: 'ninguno', texto: letra.escrito ? letra.codigo : undefined, tono: letra.escrito ? 'normal' : 'vacio' });
		}
		x += w;
	}
}

/** Los bits seguidos, sin separación, y encima cada letra según va saliendo. */
function ponerBits(l, m) {
	const { valores, leidos } = m.bits;
	const w = Math.min(28, (l.estrecho ? ANCHO_MOVIL : ANCHO_LADO) / valores.length);
	valores.forEach((bit, i) => {
		l.casilla(`bit[${i}]`, i * w, 0, { w, h: 32, lados: 'ninguno', texto: bit, tono: i < leidos ? 'tenue' : 'normal' });
	});
	l.reserva('salida', 0, -32, w, 32);
	m.salida.forEach(letra => {
		const x = (letra.de + letra.a) / 2 * w;
		l.casilla(`hueco-${letra.id}`, x, -32, { w: (letra.a - letra.de + 1) * w, h: 32, lados: 'ninguno', tono: 'a' });
		l.valor(letra, x, -32, { w: Math.min(24, w), h: 24, exacto: true });
	});
}
