import { CELDA, medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { TOPE, A_LA_VISTA } from './modelo.js';

const ANCHO = 44;
const ENTRE_FILAS = CELDA + 26;
// Las medidas de la gráfica: cada operación y cada escritura.
const COLUMNA = 25;
const POR_ESCRITURA = 5.4;

/** De un bloque al otro: el tamaño va encima y el límite para encoger, si lo hay, debajo. */
const entreBloques = m => (m.umbral ? 146 : 126);

/** Los dos bloques, cada uno en una fila, y debajo lo que ha costado cada operación. */
export function dibujarConGrafica(l, m) {
	dibujarBloques(l, m, TOPE);
	dibujarGrafica(l, m, 2 * entreBloques(m) + 84);
}

/** Para pantallas estrechas: filas de ocho y las cuentas en una línea. */
export function dibujarEstrecho(l, m) {
	const porFila = TOPE / 2;
	dibujarBloques(l, m, porFila);
	const y = 2 * (entreBloques(m) + ENTRE_FILAS) - 46;
	l.rotulo('cuentas', 0, y, `Copias en total: ${m.copias}. Media: ${mostrar(m.media)} escrituras`, { clase: 'titulo', ancla: 'inicio' });
}

// ---- Los bloques ----------------------------------------------------------------------

function dibujarBloques(l, m, porFila) {
	const w = anchoCasilla(m);
	const alto = entreBloques(m) + (TOPE / porFila - 1) * ENTRE_FILAS;
	m.bloques.forEach((bloque, k) => {
		const y = k * alto;
		if (bloque) {
			dibujarBloque(l, bloque, { w, porFila, y });
		}
		else {
			l.region('libre', 4 * w, y, 8 * w, CELDA, { tono: 'tenue' });
			l.rotulo('libre.texto', 4 * w, y, 'memoria libre');
		}
	});
	const y = m.actual * alto;
	l.puntero('arreglo', `${m.bloque.id}[0]`, { lado: 'izq', fijo: true });
	dibujarTamano(l, m, w, porFila, y);
	if (m.aparte) {
		dibujarAparte(l, m, (Math.min(m.capacidad, porFila) + 0.95) * w, y, w);
	}
}

function anchoCasilla(m) {
	const datos = [...m.bloques.flatMap(b => b?.casillas ?? []), m.aparte].filter(Boolean);
	return Math.max(ANCHO, ...datos.map(d => Math.ceil(medir(mostrar(d.v))) + 18));
}

function dibujarBloque(l, { id, casillas, direccion }, { w, porFila, y }) {
	const sitio = i => [((i % porFila) + 0.5) * w, y + Math.floor(i / porFila) * ENTRE_FILAS];
	const ultima = casillas.length - 1;
	casillas.forEach((dato, i) => {
		const lados = ultima === 0 ? 'todos' : i === 0 ? 'izq' : i === ultima ? 'der' : 'ninguno';
		l.casilla(`${id}[${i}]`, ...sitio(i), { w, indice: i, lados, tono: dato && !dato.viejo ? 'normal' : 'vacio' });
	});
	casillas.forEach((dato, i) => dato && l.valor(dato, ...sitio(i), { w: w - 10, tono: dato.viejo ? 'tenue' : 'normal' }));
	l.rotulo(`${id}.direccion`, -10, y + CELDA / 2 + 13, `dirección ${direccion}`, { clase: 'mono', ancla: 'fin' });
}

/** Encima, cuántas casillas se usan; debajo, el límite por el que se encoge. */
function dibujarTamano(l, m, w, porFila, y) {
	const enUnaFila = porFila === TOPE;
	const limite = m.umbral && m.capacidad > m.minima ? m.capacidad / m.umbral : 0;
	const parte = m.umbral === 4 ? 'un cuarto' : 'la mitad';
	if (m.tamano > 0 && m.tamano <= porFila) {
		l.tramo('tamano', 2, m.tamano * w - 2, y - 36, '');
	}
	if (limite && enUnaFila) {
		l.tramo('limite', 2, limite * w - 2, y + CELDA / 2 + 26, parte, { lado: 'abajo' });
	}
	// Con dos filas, el corchete del límite caería encima de la segunda.
	const aviso = limite && !enUnaFila ? ` (${parte} son ${limite})` : '';
	l.rotulo('tamano.texto', 0, y - 51, `Tamaño ${m.tamano}, capacidad ${m.capacidad}${aviso}`, { clase: 'titulo', ancla: 'inicio' });
}

function dibujarAparte(l, m, x, y, w) {
	l.casilla('aparte', x, y, { w });
	l.valor(m.aparte, x, y, { w: w - 10 });
	l.rotulo('papel', x, y + CELDA / 2 + 13, m.papel);
}

// ---- Lo que ha costado cada operación ----------------------------------------------------

function dibujarGrafica(l, m, suelo) {
	const ancho = A_LA_VISTA * COLUMNA;
	const techo = suelo - (TOPE + 1) * POR_ESCRITURA;
	l.rotulo('grafica.titulo', 0, techo - 16, 'Escrituras de cada operación', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('grafica.copias', ancho, techo - 16, `Copias en total: ${m.copias}`, { clase: 'titulo', ancla: 'fin' });
	l.linea('suelo', 0, suelo, ancho, suelo);
	m.trabajo.forEach((op, k) => {
		l.barra(op, (k + 0.5) * COLUMNA, suelo, { w: 16, alto: Math.max(1.5, op.escrituras * POR_ESCRITURA), texto: op.escrituras });
	});
	if (m.operaciones > 0) {
		const y = suelo - m.media * POR_ESCRITURA;
		l.linea('media', 0, y, ancho, y, { tono: 'tenue' });
		l.rotulo('media.texto', ancho + 8, y, `media ${mostrar(m.media)}`, { ancla: 'inicio' });
	}
	// Sitio para la etiqueta de la media y los números, aunque aún no estén.
	l.reserva('grafica', (ancho + 80) / 2, suelo + 12, ancho + 80, 28);
}
