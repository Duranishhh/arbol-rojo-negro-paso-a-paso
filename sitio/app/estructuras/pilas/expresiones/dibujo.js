import { esSigno, prioridad } from '../../_comun/expresiones.js';

// Todo va en un mismo lienzo, sin grupos, para que cada símbolo se vea viajar de
// la cinta a la pila y de la pila a la cuenta o a la salida.

const CELDA = 40;
/** Aquí cabe lo más largo que se escribe: −999,99. */
const ANCHO_NUMERO = 82;
const ANCHO_SIGNO = 56;
/** Casillas que se ven en una pila, aunque no hagan falta tantas. */
const HUECOS = 4;
/** De la cinta a lo que hay debajo. */
const ABAJO = 96;
/** En una pantalla estrecha, la cinta sigue en otro renglón y deja sitio al puntero. */
const POR_RENGLON = 10;
const SALTO_CINTA = 92;

export function dibujarPostfija(l, m) {
	const y = dibujarCinta(l, m, 'Expresión postfija');
	dibujarPila(l, 'numeros', 'Pila de números', m, { x: 0, y, w: ANCHO_NUMERO });
	dibujarCuenta(l, m, { x: 196, y });
}

export function dibujarConversion(l, m) {
	const y = dibujarCinta(l, m, 'Expresión infija, la de siempre', tonoDe);
	const derecha = l.estrecho ? 150 : 170;
	dibujarPila(l, 'signos', 'Pila de signos', m, { x: 0, y, w: ANCHO_SIGNO, tono: tonoDe });
	dibujarPrioridades(l, derecha, y);
	dibujarSalida(l, m, derecha, y);
}

export function dibujarCalculo(l, m) {
	const y = dibujarCinta(l, m, 'Expresión infija, la de siempre', tonoDe);
	dibujarPila(l, 'numeros', 'Números', m, { x: 0, y, w: ANCHO_NUMERO });
	dibujarPila(l, 'signos', 'Signos', m, { x: 164, y, w: ANCHO_SIGNO, tono: tonoDe });
	dibujarPrioridades(l, 304, y);
	dibujarCuenta(l, m, { x: 304, y: y + 78, tono: tonoDe });
}

/** El color de un signo dice su prioridad, y es el mismo en todas partes. */
const tonoDe = simbolo => (esSigno(simbolo) ? (prioridad(simbolo) === 2 ? 'a' : 'b') : undefined);
const sinTono = () => undefined;

// ---- Tiras: la cinta y la salida ------------------------------------------------

/** Lo que falta por leer está encima de su casilla; de lo leído solo queda el recuerdo. */
function dibujarCinta(l, m, titulo, tono = sinTono) {
	l.rotulo('cinta.titulo', 0, -36, titulo, { clase: 'titulo', ancla: 'inicio' });
	const simbolos = m.simbolos.length ? m.simbolos : [null, null, null, null, null];
	const renglones = dibujarTira(l, 'cinta', simbolos, { porRenglon: POR_RENGLON, salto: SALTO_CINTA, leidos: m.leidos, tono });
	if (m.leyendo !== null) {
		l.puntero('leyendo', `cinta[${m.leyendo}]`);
	}
	return (renglones - 1) * SALTO_CINTA + ABAJO;
}

function dibujarSalida(l, m, x, arriba) {
	const cuantos = Math.max(m.salida.length, m.simbolos.filter(s => s.v !== '(' && s.v !== ')').length) || HUECOS;
	const casillas = Array.from({ length: cuantos }, (_, i) => m.salida[i] || null);
	const porRenglon = 6;
	const partida = l.estrecho && cuantos > porRenglon;
	// Con un solo renglón queda a la altura de la base de la pila.
	const y = alturaDeLaBase(m, arriba) - (partida ? CELDA : 0);
	l.rotulo('salida.titulo', x, y - 38, 'Salida, en postfija', { clase: 'titulo', ancla: 'inicio' });
	dibujarTira(l, 'salida', casillas, { x, y, porRenglon, tono: tonoDe });
}

/** Casillas seguidas, en varios renglones si la pantalla es estrecha. Devuelve cuántos ocupa. */
function dibujarTira(l, nombre, datos, { x = 0, y = 0, porRenglon, salto = CELDA, leidos = 0, tono }) {
	const largo = l.estrecho ? porRenglon : datos.length;
	const sitio = i => [x + (i % largo + 0.5) * CELDA, y + Math.floor(i / largo) * salto];
	datos.forEach((dato, i) => {
		const leido = i < leidos;
		const columna = i % largo;
		const enSuRenglon = Math.min(largo, datos.length - i + columna);
		l.casilla(`${nombre}[${i}]`, ...sitio(i), {
			w: CELDA, h: CELDA, lados: lados(columna, enSuRenglon), tono: leido ? 'tenue' : dato ? 'normal' : 'vacio', texto: leido ? dato.v : undefined
		});
	});
	datos.forEach((dato, i) => {
		if (dato && i >= leidos) {
			l.valor(dato, ...sitio(i), { w: 30, h: 30, tono: tono(dato) });
		}
	});
	return Math.ceil(datos.length / largo);
}

function lados(i, cuantos) {
	return cuantos === 1 ? 'todos' : i === 0 ? 'izq' : i === cuantos - 1 ? 'der' : 'ninguno';
}

// ---- Pilas ----------------------------------------------------------------------

/** Las pilas se dibujan desde el principio con la altura que alcanzarán: así la base no se mueve. */
const huecosDe = m => Math.max(HUECOS, m.altura);
const alturaDeLaBase = (m, arriba) => arriba + 24 + (huecosDe(m) - 0.5) * CELDA;

/** Pila vertical con la base abajo. x es su borde izquierdo. */
function dibujarPila(l, nombre, titulo, m, { x, y, w, tono = sinTono }) {
	const datos = m[nombre];
	l.rotulo(`${nombre}.titulo`, x, y, titulo, { clase: 'titulo', ancla: 'inicio' });
	const casillas = Array.from({ length: huecosDe(m) }, (_, i) => datos[i] || null);
	l.fila(nombre, casillas, { x: x + w / 2, y: alturaDeLaBase(m, y), w, h: CELDA, vertical: true, indices: false, tonoValor: (i, dato) => tono(dato) });
	if (datos.length > 0) {
		l.puntero(`cima.${nombre}`, `${nombre}[${datos.length - 1}]`, { fijo: true, lado: 'der', texto: 'cima' });
	}
}

// ---- Cuenta y prioridades -------------------------------------------------------

/** La cuenta en marcha: izquierda, signo, derecha y resultado, que en una pantalla estrecha baja de renglón. */
function dibujarCuenta(l, m, { x, y, tono = sinTono }) {
	const { izq, signo, der, resultado } = m.cuentaEnMarcha || {};
	const w = ANCHO_NUMERO;
	const fila = y + 24 + CELDA / 2;
	const [enSigno, enDerecha] = [x + w + 22, x + w * 1.5 + 44];
	const [igualX, resultadoX, resultadoY] = l.estrecho ? [enSigno, enDerecha, fila + 76] : [x + w * 2 + 59, x + w * 2.5 + 74, fila];
	l.rotulo('cuenta.titulo', x, y, 'Cuenta', { clase: 'titulo', ancla: 'inicio' });
	for (const [nombre, cx, ancho, dato] of [['izquierda', x + w / 2, w, izq], ['signo', enSigno, CELDA, signo], ['derecha', enDerecha, w, der]]) {
		l.casilla(`cuenta.${nombre}`, cx, fila, { w: ancho, h: CELDA, tono: dato ? 'normal' : 'vacio' });
		l.rotulo(`cuenta.${nombre}.nombre`, cx, fila + 33, nombre);
		if (dato) {
			l.valor(dato, cx, fila, { w: ancho - 10, h: 30, tono: tono(dato) });
		}
	}
	l.rotulo('cuenta.igual', igualX, resultadoY, '=', { clase: 'dato' });
	l.casilla('cuenta.resultado', resultadoX, resultadoY, { w, h: CELDA, tono: resultado ? 'tenue' : 'vacio', texto: resultado });
	l.rotulo('cuenta.resultado.nombre', resultadoX, resultadoY + 33, 'resultado');
}

function dibujarPrioridades(l, x, y) {
	l.rotulo('prioridad.titulo', x, y, 'Prioridad', { clase: 'titulo', ancla: 'inicio' });
	const ficha = (signo, cx) => l.casilla(`prioridad.${signo}`, cx, y + 36, { w: 32, h: 32, texto: signo, tono: tonoDe({ v: signo }) });
	const [texto, hueco] = l.estrecho ? ['antes que', 74] : ['van antes que', 90];
	ficha('×', x + 16);
	ficha('÷', x + 52);
	l.rotulo('prioridad.antes', x + 68 + hueco / 2, y + 36, texto);
	ficha('+', x + 84 + hueco);
	ficha('−', x + 120 + hueco);
}
