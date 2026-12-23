// El árbol va tumbado, como el cuadro de un torneo: a la izquierda esperan las
// listas, en las hojas está el primero de cada una y cada ronda queda más a la
// derecha. Debajo, la salida, en el orden en que van saliendo los campeones.

const LETRAS = 'ABCDEFGH';
const RONDA = 104;
const HOJA = { w: 50, h: 40 };
const ALTO_CELDA = 32;
const ANCHO_SALIDA = 576;
const HASTA_CAMPEON = 130;

export function dibujarGanadores(l, m) {
	const cuadro = medirCuadro(m);
	dibujarCuadro(l, m, cuadro, i => (ganoSuPartido(m, i) ? 'fuerte' : 'normal'));
	l.puntero('campeón', 'n1', { fijo: true, lado: 'arriba' });
	dibujarSalida(l, m, cuadro);
}

export function dibujarPerdedores(l, m) {
	const cuadro = medirCuadro(m, HASTA_CAMPEON);
	const { sitio } = cuadro;
	dibujarCuadro(l, m, cuadro);
	l.nodo('campeon', ...sitio(0), { forma: 'caja', w: 54, tono: m.campeon ? 'normal' : 'vacio' });
	l.arista('e1', 'n1', 'campeon', { flecha: false });
	l.puntero('campeón', 'campeon', { fijo: true, lado: 'arriba' });
	if (m.campeon) {
		jugador(l, m.campeon, sitio(0));
	}
	m.pasan.forEach((dato, i) => {
		if (dato) {
			jugador(l, dato, enMedio(sitio(i), sitio(i >> 1)), { tono: 'a', w: 32, h: 32 });
		}
	});
	dibujarSalida(l, m, cuadro);
}

// ---- Medidas ------------------------------------------------------------------

/** Ancho de las casillas: el que pide el número más largo, para que ninguno se salga. */
function anchoCelda(m) {
	const cifras = [...m.hojas, ...m.listas.flat(), ...m.salida].filter(d => d && d.v < Infinity).map(d => String(d.v).length);
	return Math.max(36, 12 + 10 * Math.max(0, ...cifras));
}

/** Dónde cae cada lugar del árbol. El 0 es la casilla que sigue a la final. */
function medirCuadro(m, trasLaFinal = 0) {
	const ancho = m.ancho || 4;
	const alto = ancho > 4 ? 48 : 64;
	const rondas = Math.log2(ancho);
	const sitio = i => {
		if (i === 0) {
			return [rondas * RONDA + trasLaFinal, 0];
		}
		const nivel = Math.floor(Math.log2(i));
		const cuantos = 2 ** nivel;
		return [(rondas - nivel) * RONDA, (i - cuantos - (cuantos - 1) / 2) * alto * (ancho / cuantos)];
	};
	const celda = { w: anchoCelda(m), h: ALTO_CELDA };
	// Centro de la primera casilla de cada lista, contando desde su hoja.
	const espera = -(HOJA.w / 2 + 18 + celda.w / 2);
	const masLarga = Math.max(1, m.esperan, ...m.listas.map(lista => lista.length));
	const letras = espera - (masLarga - 0.5) * celda.w - 14;
	return { ancho, sitio, celda, espera, letras, abajo: ancho * alto / 2, centro: (letras + rondas * RONDA + trasLaFinal) / 2 };
}

const enMedio = ([x1, y1], [x2, y2]) => [(x1 + x2) / 2, (y1 + y2) / 2];

// ---- Piezas -------------------------------------------------------------------

function dibujarCuadro(l, m, cuadro, trazo = () => 'normal') {
	const { ancho, sitio } = cuadro;
	for (let i = 1; i < 2 * ancho; i++) {
		if (i < ancho) {
			l.nodo(`n${i}`, ...sitio(i), { tono: m.nodos[i] ? 'normal' : 'vacio' });
			jugador(l, m.nodos[i], sitio(i));
		}
		else {
			dibujarHoja(l, m, i - ancho, sitio(i));
			dibujarLista(l, m, i - ancho, sitio(i), cuadro);
		}
		if (i > 1) {
			l.arista(`e${i}`, `n${i}`, `n${i >> 1}`, { flecha: false, tono: trazo(i) });
		}
	}
}

function dibujarHoja(l, m, f, [x, y]) {
	const dato = m.hojas[f];
	l.nodo(`n${(m.ancho || 4) + f}`, x, y, { forma: 'caja', ...HOJA, tono: dato ? 'normal' : 'vacio' });
	if (dato) {
		l.valor(dato, x, y, { w: HOJA.w - 8, h: HOJA.h - 8 });
	}
}

/** Los que esperan, a la izquierda de su hoja y con el siguiente pegado a ella. */
function dibujarLista(l, m, f, [x, y], { celda, espera, letras }) {
	if (m.listas[f]) {
		l.rotulo(`letra-${f}`, letras, y, LETRAS[f], { clase: 'fuerte' });
		casillas(l, LETRAS[f], m.listas[f], m.listas[f].length, celda, k => [x + espera - k * celda.w, y]);
	}
}

/** Dentro del árbol, cada jugador lleva la letra de su lista. */
function jugador(l, dato, [x, y], opciones = {}) {
	if (dato) {
		l.valor(dato, x, y, { w: 38, h: 38, forma: 'circulo', insignia: dato.v < Infinity ? LETRAS[dato.lista] : undefined, ...opciones });
	}
}

function casillas(l, nombre, datos, cuantas, celda, pos) {
	for (let k = 0; k < cuantas; k++) {
		l.casilla(`${nombre}[${k}]`, ...pos(k), { ...celda, lados: 'ninguno', tono: datos[k] ? 'normal' : 'vacio' });
	}
	datos.forEach((dato, k) => l.valor(dato, ...pos(k), { w: celda.w - 6, h: celda.h - 6 }));
}

function dibujarSalida(l, m, { abajo, centro, celda }) {
	const cuantas = m.total || 8;
	const porFila = Math.floor(ANCHO_SALIDA / celda.w);
	const izquierda = centro - (Math.min(cuantas, porFila) - 1) / 2 * celda.w;
	const arriba = abajo + 64;
	l.rotulo('titulo-salida', izquierda - celda.w / 2, arriba - 30, 'Salida', { clase: 'titulo', ancla: 'inicio' });
	casillas(l, 'salida', m.salida, cuantas, celda, k => [izquierda + k % porFila * celda.w, arriba + Math.floor(k / porFila) * (celda.h + 8)]);
}

/** ¿El que está en el lugar i pasó también al siguiente? */
function ganoSuPartido(m, i) {
	const [aqui, despues] = [m.llega(i), m.nodos[i >> 1]];
	return Boolean(aqui && despues && aqui.v < Infinity && aqui.lista === despues.lista);
}
