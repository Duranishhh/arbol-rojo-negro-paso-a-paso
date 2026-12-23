// De arriba abajo: la palabra que se está tratando, sus funciones hash, cada una
// encima de la posición que ha dado, y el filtro. Debajo del todo, lo que el
// filtro no tiene: la lista de palabras añadidas de verdad.

import { medir } from '../../../vista/medidas.js';

const ALTO = 44;
const PALABRA = -142;
const FUNCION = -74;
/** Primera fila de palabras añadidas, y lo que baja cada una. */
const LISTA = { y: 126, salto: 38, alto: 30 };
const RENGLON = 21;

/** Medidas según la pantalla. En el móvil las casillas se estrechan para que la letra no encoja. */
function medidas(tamano, estrecho) {
	if (estrecho) {
		const w = Math.max(22, Math.min(44, 352 / tamano));
		return { w, ancho: Math.max(tamano * w, 352) };
	}
	const w = tamano <= 12 ? 44 : tamano <= 16 ? 38 : 32;
	return { w, ancho: Math.max(tamano * w, 560) };
}

export const dibujarBits = figura('bits', 'Bits a 1', m => i => (m.casillas[i] ? 'a' : 'vacio'));

export const dibujarContadores = figura('contadores', 'Contadores usados', m => i => (m.casillas[i] === m.tope ? 'd' : m.casillas[i] ? 'a' : 'vacio'));

function figura(nombreFila, nombreOcupadas, tonos) {
	return (l, m) => {
		const { w, ancho } = medidas(m.tamano, l.estrecho);
		const x = i => (i - (m.tamano - 1) / 2) * w;
		const izquierda = x(0) - w / 2 - 14;
		dibujarFila(l, m, { w, x, tono: tonos(m) });
		if (!l.estrecho) {
			l.rotulo('nombre.fila', izquierda, 0, nombreFila, { ancla: 'fin' });
		}
		if (m.actual) {
			dibujarFunciones(l, m.actual, { w, x });
		}
		if (m.actual && !l.estrecho) {
			l.rotulo('nombre.funciones', izquierda, FUNCION, 'funciones', { ancla: 'fin' });
		}
		const abajo = dibujarPalabras(l, m.palabras, ancho);
		m.origen.forEach(({ palabra, posicion }) => dibujarOrigen(l, palabra, posicion));
		const ocupadas = m.casillas.filter(c => c > 0).length;
		renglones(l, 'medidor', abajo, [`${nombreOcupadas}: ${ocupadas} de ${m.tamano}.`, `Falsos positivos que cabe esperar: ${m.falsos} de cada 100.`]);
	};
}

/** De una palabra añadida a una de sus posiciones. Antes de torcer, la flecha sale de la lista. */
function dibujarOrigen(l, palabra, posicion) {
	const { x, y } = l.piezas.get(l.claveDe(palabra.id));
	const estilo = { puerto: 'arriba', estado: 'comparando' };
	const salida = `salida.${posicion}`;
	if (y > LISTA.y) {
		l.ancla(salida, x, LISTA.y - LISTA.alto / 2);
		l.arista(`tallo.${posicion}`, palabra.id, salida, { ...estilo, flecha: false });
	}
	l.arista(`origen.${posicion}`, y > LISTA.y ? salida : palabra.id, `c[${posicion}]`, { ...estilo, puertoFin: { lado: 'abajo', dy: 24 } });
}

/** Frases seguidas o, si la pantalla es estrecha, una debajo de otra. Devuelve dónde cae la última. */
function renglones(l, nombre, y, frases) {
	const lineas = l.estrecho ? frases : [frases.join(' ')];
	lineas.forEach((linea, i) => l.rotulo(`${nombre}.${i}`, 0, y + (i + 1) * RENGLON, linea));
	return y + lineas.length * RENGLON;
}

function dibujarFila(l, m, { w, x, tono }) {
	const n = m.tamano;
	m.casillas.forEach((valor, i) => {
		l.casilla(`c[${i}]`, x(i), 0, { w, h: ALTO, texto: valor, indice: i, tono: tono(i), lados: i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno' });
	});
}

/** Cada función va justo encima de su posición, así ninguna flecha se cruza. */
function dibujarFunciones(l, { dato, posiciones, vamos }, { w, x }) {
	l.valor(dato, 0, PALABRA, { h: 34, tono: 'b' });
	posiciones.forEach((p, i) => {
		const ahora = i === vamos ? 'activo' : undefined;
		l.nodo(`f${i}`, x(p), FUNCION, { texto: w < 32 ? i + 1 : `${i + 1}.ª`, forma: 'caja', w: w - 4, h: 30, estado: ahora });
		l.arista(`rayo${i}`, dato.id, `f${i}`, { flecha: false, tono: 'tenue' });
		l.arista(`cae${i}`, `f${i}`, `c[${p}]`, { estado: ahora });
	});
}

/**
 * La lista de lo añadido, repartida a lo ancho. Si hay varias filas, van al
 * tresbolillo: así la flecha que sale de una no pasa por detrás de la de encima.
 * Devuelve hasta dónde llega.
 */
function dibujarPalabras(l, palabras, ancho) {
	const anchoDe = dato => Math.ceil(medir(dato.v) + 22);
	const caben = Math.max(1, Math.floor(ancho / (Math.max(0, ...palabras.map(anchoDe)) + 12) - 0.5));
	const filas = Math.max(1, Math.ceil(palabras.length / caben));
	const porFila = Math.ceil(palabras.length / filas);
	const hueco = ancho / (filas > 1 ? porFila + 0.5 : porFila);
	const alto = filas * LISTA.salto + 10;
	const arriba = LISTA.y - LISTA.salto / 2 - 5;
	l.region('lista', 0, arriba + alto / 2, ancho, alto, { trazo: 'discontinuo' });
	palabras.forEach((dato, k) => {
		const fila = Math.floor(k / porFila);
		const cx = (k % porFila + 0.5 + (fila % 2) / 2) * hueco - ancho / 2;
		l.valor(dato, cx, LISTA.y + fila * LISTA.salto, { w: anchoDe(dato), h: LISTA.alto, tono: 'b' });
	});
	if (palabras.length === 0) {
		l.rotulo('ninguna', 0, LISTA.y, 'ninguna todavía');
	}
	return renglones(l, 'nombre.lista', arriba + alto - 7, ['Palabras añadidas. El filtro no las guarda:', 'están aquí para que puedas comprobar si acierta.']);
}
