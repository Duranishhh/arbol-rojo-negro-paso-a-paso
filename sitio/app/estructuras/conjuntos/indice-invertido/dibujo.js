// A la izquierda, los documentos; a la derecha, el índice: una fila por palabra.
// Al mezclar dos listas, el índice deja su sitio a esas dos, una sobre otra.

import { anchoNodo } from '../../../vista/medidas.js';

const FILA = 40;
const NUMERO = { w: 34, h: 32 };
const PALABRA = { w: 94, h: 32 };
/** Dónde empieza la primera palabra de un documento y qué hueco deja con la siguiente. */
const SANGRIA = 44;
const HUECO = 6;
const ANCHO_DOCUMENTOS = 290;
const SEPARACION = 54;
const FLECHA = 26;
const TITULO = 34;

const anchoDe = documento => documento.palabras.reduce((x, p) => x + anchoNodo(p.v) + HUECO, SANGRIA) + 2;

/** Lo que ocupan las palabras de una columna: el ancho de siempre o el de la más larga. */
const anchoColumna = (minimo, palabras) => Math.max(minimo, ...palabras.map(anchoNodo));

export function dibujar(l, m) {
	const ancho = Math.max(ANCHO_DOCUMENTOS, ...m.documentos.map(anchoDe));
	dibujarDocumentos(l, m.documentos, ancho);
	if (m.consulta) {
		dibujarConsulta(l, m.consulta, ancho + SEPARACION);
		return;
	}
	dibujarIndice(l, m, ancho + SEPARACION, 0);
}

/** Para el móvil: el índice y, encima, el documento que entra. Durante una mezcla, solo las dos listas. */
export function dibujarSoloIndice(l, m) {
	const actual = m.documentos.find(d => d.id === m.actual);
	if (m.consulta) {
		dibujarConsulta(l, m.consulta, 0);
		return;
	}
	if (actual) {
		dibujarDocumento(l, actual, 0, Math.max(ANCHO_DOCUMENTOS, anchoDe(actual)));
	}
	dibujarIndice(l, m, 0, actual ? 2 * FILA + 10 : 0);
}

// ---- Los documentos -----------------------------------------------------------

function dibujarDocumentos(l, documentos, ancho) {
	l.rotulo('documentos', 0, -TITULO, 'Documentos', { clase: 'titulo', ancla: 'inicio' });
	if (documentos.length === 0) {
		l.rotulo('sinDocumentos', 0, 0, 'Todavía no hay ninguno', { ancla: 'inicio' });
	}
	documentos.forEach((d, i) => dibujarDocumento(l, d, i * FILA, ancho));
}

function dibujarDocumento(l, documento, y, ancho) {
	l.region(documento.id, ancho / 2, y, ancho, FILA - 4);
	l.valor(documento.numero, 21, y, { w: 26, h: 26, tono: 'neutro' });
	let x = SANGRIA;
	for (const palabra of documento.palabras) {
		const w = anchoNodo(palabra.v);
		l.nodo(palabra.id, x + w / 2, y, { texto: palabra.v, forma: 'caja', w, h: 28 });
		x += w + HUECO;
	}
}

// ---- El índice ----------------------------------------------------------------

function dibujarIndice(l, m, x, y) {
	const w = anchoColumna(PALABRA.w, m.palabras());
	const xLista = x + w + FLECHA;
	l.rotulo('diccionario', x, y - TITULO, 'Diccionario', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('listas', xLista, y - TITULO, 'Documentos en los que sale', { clase: 'titulo', ancla: 'inicio' });
	if (m.filas.length === 0) {
		l.casilla('sinPalabras', x + w / 2, y, { ...PALABRA, tono: 'vacio' });
		l.rotulo('vacio', xLista, y, 'Ninguna palabra todavía', { ancla: 'inicio' });
	}
	m.filas.forEach((f, i) => {
		const yFila = y + i * FILA;
		l.nodo(f.id, x + w / 2, yFila, { texto: f.v, forma: 'caja', w, h: PALABRA.h, tono: 'a', desde: f.desde });
		dibujarLista(l, f.id, f.lista, xLista, yFila);
		l.arista(`${f.id}.lista`, f.id, `${f.id}[0]`);
	});
}

/** Números en casillas seguidas. Los que quedan antes del cursor ya no cuentan. */
function dibujarLista(l, nombre, numeros, x, y, cursor = 0) {
	numeros.forEach((d, i) => {
		const xCasilla = centro(x, i);
		l.casilla(`${nombre}[${i}]`, xCasilla, y, NUMERO);
		l.valor(d, xCasilla, y, { w: 26, h: 24, tono: i < cursor ? 'tenue' : 'normal' });
	});
}

const centro = (x, i) => x + NUMERO.w * (i + 0.5);

// ---- La consulta de dos palabras ------------------------------------------------

const ALTURAS = { arriba: 58, abajo: 98, resultado: 188 };
const NOMBRE = 88;

function dibujarConsulta(l, { listas, resultado }, x) {
	const xLista = x + anchoColumna(NOMBRE, listas.map(lista => lista.palabra));
	l.rotulo('consulta', x, -TITULO, 'Las dos listas, de cerca', { clase: 'titulo', ancla: 'inicio' });
	dibujarConCursor(l, listas[0], xLista, 'arriba');
	dibujarConCursor(l, listas[1], xLista, 'abajo');
	l.rotulo('resultado', xLista - 12, ALTURAS.resultado, 'resultado', { clase: 'fuerte', ancla: 'fin' });
	if (resultado.length === 0) {
		l.casilla('r[0]', centro(xLista, 0), ALTURAS.resultado, { ...NUMERO, tono: 'vacio' });
	}
	dibujarLista(l, 'r', resultado, xLista, ALTURAS.resultado);
}

function dibujarConCursor(l, lista, x, lado) {
	const y = ALTURAS[lado];
	const n = lista.numeros.length;
	l.rotulo(`nombre-${lista.id}`, x - 12, y, lista.palabra, { clase: 'fuerte', ancla: 'fin' });
	dibujarLista(l, lista.id, lista.numeros, x, y, lista.cursor);
	l.ancla(`${lista.id}[${n}]`, centro(x, n), y, NUMERO.w, NUMERO.h);
	if (lista.cursor === n) {
		l.rotulo(`fin-${lista.id}`, centro(x, n), y, 'fin');
	}
	l.puntero(`cursor-${lado}`, `${lista.id}[${lista.cursor}]`, { lado, texto: 'cursor' });
}
