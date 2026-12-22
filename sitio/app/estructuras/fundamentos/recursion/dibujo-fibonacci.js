import { colocarArbol } from '../../../vista/disposicion.js';
import { dibujarPila, dibujarHueco, escribir, altoPila, MARGEN, TITULO } from './dibujo.js';
import { nombre } from './modelo-fibonacci.js';

const W = 236;
/** Dónde cae cada cosa dentro de un marco, desde su borde izquierdo. */
const SITIO = { nombre: 24, igual: 44, primero: 76, mas: 107, segundo: 138, resultado: 206 };
const NOTA = 46;

/**
 * cabecera: del centro de la primera llamada al título. nivel: de una fila del
 * árbol a la siguiente. marco: alto de un marco. w y h: tamaño de cada llamada.
 */
const HOLGADO = { cabecera: 48, nivel: 62, marco: 38, w: 57, h: 32, separacion: 16, dibujarLlamada: enUnRenglon };
const APRETADO = { cabecera: 40, nivel: 50, marco: 30, w: 34, h: 38, separacion: 9, dibujarLlamada: enDosRenglones };
/** Desde el puesto 6 el árbol es muy ancho: se junta para que no quede diminuto. */
const separar = (m, { separacion }) => (m.raiz?.n > 5 ? 9 : separacion);

/** El árbol a la izquierda y, a la derecha, la pila y el cuaderno. */
export function dibujar(l, m) {
	const arbol = dibujarArbol(l, m, HOLGADO);
	const x = arbol.x2 + 40 + MARGEN + W / 2;
	const suelo = TITULO - HOLGADO.cabecera + altoPila(altura(m), HOLGADO.marco);
	dibujarMarcos(l, m, x, suelo, HOLGADO.marco);
	dibujarCuaderno(l, m, x - W / 2, suelo + 70);
}

/** Todo en una columna, para pantallas estrechas. */
export function dibujarEnColumna(l, m) {
	const arbol = dibujarArbol(l, m, APRETADO);
	const x = Math.min(0, arbol.x1 + MARGEN + W / 2);
	const suelo = arbol.y2 + 46 + TITULO + altoPila(altura(m), APRETADO.marco);
	dibujarMarcos(l, m, x, suelo, APRETADO.marco);
	dibujarCuaderno(l, m, x + W / 2 + 34, suelo - NOTA / 2);
}

const altura = m => Math.max(1, m.raiz?.n ?? 3);

// ---- El árbol -------------------------------------------------------------------

/** Se coloca el árbol completo y se dibujan solo las llamadas ya hechas. */
function dibujarArbol(l, m, medidas) {
	const { cabecera, nivel, w, h, dibujarLlamada } = medidas;
	const puestos = colocarArbol(m.raiz, n => n.hijos, () => w, separar(m, medidas));
	const xs = puestos.map(p => p.x);
	const caja = { x1: Math.min(-70, ...xs.map(x => x - w / 2)), x2: Math.max(70, ...xs.map(x => x + w / 2)), y2: Math.max(0, ...puestos.map(p => p.nivel)) * nivel + h / 2 };
	l.reserva('arbol.sitio', (caja.x1 + caja.x2) / 2, (caja.y2 - cabecera) / 2, caja.x2 - caja.x1, caja.y2 + cabecera);
	l.rotulo('arbol.titulo', caja.x1, -cabecera, 'Árbol de llamadas', { clase: 'titulo', ancla: 'inicio' });
	if (!m.raiz) {
		l.rotulo('arbol.vacio', 0, 0, 'aún no hay ninguna');
	}
	const enPila = new Set(m.marcos.map(marco => marco.nodo.id));
	for (const { nodo, x, nivel: k, padre, indice } of puestos.filter(p => p.nodo.hecha)) {
		dibujarLlamada(l, nodo, x, k * nivel, { w, h, tono: TONOS[nodo.clase] });
		if (padre) {
			// El camino grueso es, marco a marco, lo que hay en la pila.
			l.arista(`${padre.id}.h${indice}`, padre.id, nodo.id, { flecha: false, tono: enPila.has(nodo.id) ? 'fuerte' : 'normal' });
		}
	}
	dibujarLeyenda(l, puestos, caja.x1, caja.y2 + 22);
	return caja;
}

/** «F₃ = 2», o solo «F₃» si aún no se sabe cuánto vale. */
function enUnRenglon(l, { id, n, valor }, x, y, opciones) {
	l.nodo(id, x, y, { ...opciones, texto: valor === null ? nombre(n) : `${nombre(n)} = ${valor}` });
}

/** El nombre arriba y el valor debajo: ocupa mucho menos a lo ancho. */
function enDosRenglones(l, { id, n, valor }, x, y, opciones) {
	l.nodo(id, x, y, { ...opciones, forma: 'caja' });
	escribir(l, `${id}.nombre`, x, valor === null ? y : y - 9, nombre(n));
	if (valor !== null) {
		escribir(l, `${id}.valor`, x, y + 9, valor);
	}
}

const TONOS = { repetida: 'b', apuntada: 'c' };
const RAZONES = { repetida: 'trabajo repetido', apuntada: 'leído del cuaderno' };

/** Qué significa el color, en cuanto aparece la primera llamada con él. */
function dibujarLeyenda(l, puestos, x, y) {
	const clase = puestos.find(p => p.nodo.hecha && RAZONES[p.nodo.clase])?.nodo.clase;
	if (clase) {
		l.casilla('leyenda.color', x + 10, y, { w: 16, h: 16, tono: TONOS[clase] });
		l.rotulo('leyenda', x + 26, y, RAZONES[clase], { ancla: 'inicio' });
	}
}

// ---- La pila y el cuaderno --------------------------------------------------------

function dibujarMarcos(l, m, x, suelo, h) {
	dibujarPila(l, m.marcos, { x, suelo, w: W, h, alto: altura(m), contenido: (marco, cx, cy) => dibujarMarco(l, marco, cx - W / 2, cy, h - 10) });
}

/** Quién es, sus dos sumandos y el resultado. */
function dibujarMarco(l, { id, n, nodo, sumandos, resultado }, x, y, h) {
	escribir(l, `${id}.nombre`, x + SITIO.nombre, y, nombre(n));
	escribir(l, `${id}.igual`, x + SITIO.igual, y, '=');
	if (nodo.hijos.length === 0) {
		escribir(l, `${id}.nota`, x + SITIO.mas, y, nodo.clase === 'apuntada' ? 'del cuaderno' : 'caso base');
	}
	else {
		dibujarHueco(l, `${id}.primero`, x + SITIO.primero, y, sumandos[0], { w: 44, h, espera: nombre(n - 1) });
		escribir(l, `${id}.mas`, x + SITIO.mas, y, '+');
		dibujarHueco(l, `${id}.segundo`, x + SITIO.segundo, y, sumandos[1], { w: 44, h, espera: nombre(n - 2) });
		escribir(l, `${id}.total`, x + (SITIO.segundo + SITIO.resultado) / 2, y, '=');
	}
	dibujarHueco(l, `${id}.resultado`, x + SITIO.resultado, y, resultado, { w: 44, h });
}

/** Una casilla por puesto, del 2 en adelante. */
function dibujarCuaderno(l, m, x, y) {
	if (!m.cuaderno) {
		return;
	}
	l.rotulo('cuaderno.titulo', x, y - 38, 'Cuaderno', { clase: 'titulo', ancla: 'inicio' });
	m.cuaderno.forEach((nota, i) => {
		const cx = x + NOTA * (i + 0.5);
		l.casilla(`cuaderno[${i}]`, cx, y, { w: NOTA, h: 38, indice: nombre(i + 2), tono: nota ? 'normal' : 'vacio', lados: 'ninguno' });
		if (nota) {
			l.valor(nota, cx, y, { w: 36, h: 28 });
		}
	});
}
