import { dibujarHoja, visible } from './dibujo.js';
import { MAX_ANADIDO } from './modelo-piezas.js';

const CASILLA = 26;
const ALTO = 32;
const ENTRE_FILAS = 78;

/** La tabla: anchos de «número», «búfer», «empieza» y «letras». */
const COLUMNAS = [28, 88, 70, 56];
const TITULOS = ['', 'búfer', 'empieza', 'letras'];
const ANCHO_TABLA = COLUMNAS.reduce((suma, w) => suma + w, 0);
const FILA_TABLA = { alto: 32, paso: 36 };

export function dibujarPiezas(l, m) {
	dibujarLetras(l, m, { porFila: 24, sitioLibre: MAX_ANADIDO });
	l.grupo('tabla', 'Tabla de piezas', g => dibujarTabla(g, m, 6), { donde: 'derecha', alinear: 'inicio', separacion: 36 });
}

/** Para pantallas estrechas: filas de 16 y la tabla debajo. */
export function dibujarPiezasEstrecho(l, m) {
	const usadas = m.buferes.añadido.length;
	dibujarLetras(l, m, { porFila: 16, sitioLibre: usadas < 16 ? 16 : MAX_ANADIDO });
	l.grupo('tabla', 'Tabla de piezas', g => dibujarTabla(g, m, 3), { separacion: 12 });
}

/** La hoja y, debajo, los dos búferes. Cada pieza tiene el mismo color en todas partes. */
function dibujarLetras(l, m, { porFila, sitioLibre }) {
	const franjas = m.piezas.map((pieza, i) => ({ id: pieza.id, tono: pieza.tono, desde: m.antesDe(i), hasta: m.antesDe(i) + pieza.largo }));
	const { original, añadido } = m.buferes;
	let y = dibujarHoja(l, m.letras, m.cursor, { porFila, franjas });
	y = dibujarBufer(l, m, { nombre: 'original', letras: original, titulo: 'Búfer original: el texto que se abrió', y: y + 28, porFila });
	const conSitio = [...añadido, ...Array(sitioLibre - añadido.length).fill(null)];
	y = dibujarBufer(l, m, { nombre: 'añadido', letras: conSitio, titulo: 'Búfer de añadidos: lo que se ha escrito después', y: y + 28, porFila });
	// Las recién apuntadas aún no las lee nadie, pero van señaladas y no parecen rayadas.
	const leidas = new Set(m.letras.map(letra => letra.id));
	if ([...original, ...añadido].some(letra => !leidas.has(letra.id) && !l.estados.has(letra.id))) {
		l.rotulo('rayadas', 0, y + 16, 'Las letras rayadas no las lee ninguna pieza', { ancla: 'inicio' });
	}
}

/** Casillas de un búfer, del color de la pieza que las lee. Devuelve dónde acaba. */
function dibujarBufer(l, m, { nombre, letras, titulo, y, porFila }) {
	l.rotulo(`${nombre}.titulo`, 0, y, titulo, { clase: 'titulo', ancla: 'inicio' });
	const arriba = y + 56;
	const centro = i => [((i % porFila) + 0.5) * CASILLA, arriba + Math.floor(i / porFila) * ENTRE_FILAS];
	const suyas = m.piezas.map((pieza, k) => ({ pieza, numero: k + 1 })).filter(({ pieza }) => pieza.bufer === nombre);
	const quienLee = i => suyas.find(({ pieza }) => i >= pieza.inicio && i < pieza.inicio + pieza.largo)?.pieza;
	letras.forEach((letra, i) => {
		const tono = quienLee(i)?.tono ?? (letra ? 'borrada' : 'vacio');
		l.casilla(`${nombre}[${i}]`, ...centro(i), { w: CASILLA, h: ALTO, indice: i, lados: 'ninguno', tono });
	});
	letras.forEach((letra, i) => {
		if (letra) {
			const tono = quienLee(i) || l.estados.has(letra.id) ? 'normal' : 'tenue';
			l.valor(letra, ...centro(i), { w: CASILLA - 4, h: ALTO - 6, texto: visible(letra), tono });
		}
	});
	suyas.forEach(({ pieza, numero }) => {
		const [x, cy] = centro(pieza.inicio);
		const cabe = Math.min(pieza.largo, porFila - (pieza.inicio % porFila));
		l.tramo(`${pieza.id}.tramo`, x - CASILLA / 2 + 2, x - CASILLA / 2 + cabe * CASILLA - 2, cy - ALTO / 2 - 5, numero);
	});
	const filas = Math.max(1, Math.ceil(letras.length / porFila));
	return arriba + (filas - 1) * ENTRE_FILAS + ALTO / 2 + 18;
}

/** Una fila por pieza, en el orden en que se leen. Siempre deja sitio para unas cuantas. */
function dibujarTabla(l, m, minimo) {
	let x = 0;
	COLUMNAS.forEach((w, i) => {
		l.rotulo(`columna.${i}`, x + w / 2, 0, TITULOS[i]);
		x += w;
	});
	const { alto, paso } = FILA_TABLA;
	m.piezas.forEach((pieza, i) => {
		const datos = [i + 1, pieza.bufer === 'original' ? 'original' : 'añadidos', pieza.inicio, pieza.largo];
		l.ficha(pieza.id, ANCHO_TABLA / 2, 34 + i * paso, { h: alto, tono: pieza.tono, campos: datos.map((texto, k) => ({ nombre: 'dato', texto, w: COLUMNAS[k] })) });
	});
	if (m.piezas.length === 0) {
		l.rotulo('vacia', ANCHO_TABLA / 2, 34, 'No hay ninguna pieza');
	}
	const filas = Math.max(minimo, m.piezas.length);
	l.rotulo('versiones', 0, 30 + filas * paso, `Tablas anteriores guardadas: ${m.versiones.length}`, { ancla: 'inicio' });
}
