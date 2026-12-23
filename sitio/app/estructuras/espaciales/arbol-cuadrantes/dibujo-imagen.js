import { cuadrito, dibujarCuadros, enmarcar } from './dibujo-arbol.js';
import { PIXELES, escribirPixel, idPixel } from './modelo-imagen.js';

// La imagen se dibuja con los cuadros que se guardan: una hoja es una sola tesela,
// mida lo que mida. Lo que falta por comprimir se ve aún píxel a píxel.

const PIXEL = 42;
const HUECO = 8;

const centro = (inicio, lado) => (inicio + lado / 2) * PIXEL;
const tono = tinta => (tinta ? 'tinta' : 'normal');

export function dibujarImagenYArbol(l, m) {
	l.grupo('imagen', null, g => dibujarImagen(g, m));
	l.grupo('arbol', null, g => dibujarArbol(g, m), { donde: 'derecha', separacion: 48, alinear: 'inicio' });
}

export const dibujarSoloImagen = (l, m) => l.grupo('imagen', null, g => dibujarImagen(g, m));

export const dibujarSoloArbolImagen = (l, m) => l.grupo('arbol', null, g => dibujarArbol(g, m));

function dibujarImagen(l, m) {
	for (const n of m.nodos()) {
		const [x, y, medida] = [centro(n.c, n.lado), centro(n.f, n.lado), n.lado * PIXEL - HUECO];
		enmarcar(l, n.id, x, y, medida);
		if (!n.hijos && n.tinta === null) {
			dibujarSinMirar(l, m, n);
		}
		else if (!n.hijos) {
			l.casilla(`tesela.${n.id}`, x, y, { w: medida, h: medida, tono: tono(n.tinta) });
		}
	}
	for (let f = 0; f < PIXELES; f++) {
		l.rotulo(`fila${f}`, -10, centro(f, 1), f + 1, { clase: 'mono', ancla: 'fin' });
		l.rotulo(`columna${f}`, centro(f, 1), -14, f + 1, { clase: 'mono' });
		for (let c = 0; c < PIXELES; c++) {
			dibujarPixel(l, f, c);
		}
	}
}

/** Una pieza transparente para elegir el píxel tocándolo y, si es el elegido, su señal. */
function dibujarPixel(l, f, c) {
	const [id, x, y] = [idPixel(f, c), centro(c, 1), centro(f, 1)];
	const pieza = l.valor({ id: `toque.${id}`, v: '' }, x, y, { clave: id, w: PIXEL - 6, h: PIXEL - 6, exacto: true, tono: 'pixel', estado: '' });
	// No lleva nada escrito, pero al tocarla esto es lo que pasa a la barra.
	pieza.campos = [{ nombre: 'dato', texto: escribirPixel(f, c) }];
	if (l.estados.has(id)) {
		l.nodo(`senal.${id}`, x, y, { forma: 'punto', w: 14, h: 14, tono: 'b' });
	}
}

/** Ocupa lo mismo que una tesela, pero se ven los píxeles que mezcla. */
function dibujarSinMirar(l, m, n) {
	const w = (n.lado * PIXEL - HUECO) / n.lado;
	const sitio = (inicio, i) => inicio * PIXEL + HUECO / 2 + (i - inicio + 0.5) * w;
	for (let f = n.f; f < n.f + n.lado; f++) {
		for (let c = n.c; c < n.c + n.lado; c++) {
			l.casilla(`suelto.${idPixel(f, c)}`, sitio(n.c, c), sitio(n.f, f), { w, h: w, lados: 'ninguno', tono: tono(m.pixeles[f][c]) });
		}
	}
}

function dibujarArbol(l, m) {
	// Con muchos cuadros se hacen más pequeños, para que quepa el árbol entero.
	const medida = m.hojas().length > 40 ? 12 : 18;
	dibujarCuadros(l, m.raiz, {
		nivel: 84,
		separacion: medida === 12 ? 4 : 8,
		anchoHoja: n => (n.tinta === null ? 26 : medida),
		ponerHoja: (n, x, y) => (n.tinta === null
			? l.nodo(n.id, x, y, { forma: 'caja', w: 26, h: 26, texto: '?' })
			: cuadrito(l, n, x, y, medida, tono(n.tinta)))
	});
}
