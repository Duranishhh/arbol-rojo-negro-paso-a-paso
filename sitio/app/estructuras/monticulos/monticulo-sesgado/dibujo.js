import { colocarArbol } from '../../../vista/disposicion.js';
import { anchoNodo } from '../../../vista/medidas.js';
import { caminoDerecho } from './modelo.js';

const TONO_SEGUNDO = 'd';
const TONO_CAMINO = 'fuerte';
const ALTO_ROTULO = 40;
// Sitio mínimo para que el letrero de un árbol pequeño no toque al de al lado.
const ANCHO_ROTULO = 78;

export function dibujar(l, m, ajustes = {}) {
	const arboles = arbolesDe(m);
	const reparto = repartoPara(Math.max(0, ...arboles.map(a => altura(a.raiz))), l.estrecho);
	const separacion = l.estrecho ? 18 : 48;
	const medidas = arboles.map(a => medir(m, a.raiz, reparto.separacion));
	const total = medidas.reduce((suma, { x1, x2 }) => suma + x2 - x1, (arboles.length - 1) * separacion);
	// Todo queda centrado en 0, para que el conjunto no se vaya hacia un lado.
	let x = -total / 2;
	arboles.forEach((arbol, i) => {
		const { x1, x2 } = medidas[i];
		dibujarArbol(l, m, arbol, x - x1, reparto);
		x += x2 - x1 + separacion;
	});
	if (arboles.length === 0) {
		l.nulo('vacio', 0, 0, { texto: 'montículo vacío' });
	}
	if (ajustes.trabajo && m.trabajo.length > 0) {
		if (!l.estrecho) {
			// Los árboles cambian de ancho; así las barras no se mueven del sitio.
			l.reserva('arboles', 0, 0, 380, 80);
		}
		const sitio = l.estrecho ? { separacion: 30 } : { donde: 'derecha', alinear: 'inicio', separacion: 40 };
		l.grupo('trabajo', 'Comparaciones de cada operación', g => dibujarTrabajo(g, m.trabajo), sitio);
	}
}

/** Cuánto baja cada nivel y cuánto se separan los nodos, según lo alto que sea el árbol. */
function repartoPara(alto, estrecho) {
	if (alto > 8 && !estrecho) {
		// Una cadena muy larga se tumba: así cabe en el lienzo sin quedar diminuta.
		return { nivel: 36, separacion: 60 };
	}
	return { nivel: alto > 5 ? 54 : 66, separacion: 16 };
}

/** Lo que hay a la vista: un montículo o, durante la fusión, el resultado y lo que falta. */
function arbolesDe(m) {
	if (m.raiz) {
		return [{ raiz: m.raiz, camino: true, pie: true }];
	}
	return [
		{ raiz: m.resultado, titulo: 'resultado' },
		...m.faltan.map((raiz, i) => ({ raiz, titulo: m.nombres[i], camino: true }))
	].filter(a => a.raiz);
}

/** Los hijos de un nodo. El hueco que espera a la fusión se dibuja como un nulo. */
function hijosDe(m, n) {
	const hueco = { hoja: true, hueco: true, id: `${n.id}.espera` };
	return n === m.hueco ? [hueco, n.der] : [n.izq, n.der];
}

function dibujarArbol(l, m, { raiz, titulo, camino, pie }, x, { nivel, separacion }) {
	const derecho = camino ? caminoDerecho(raiz) : [];
	const puestos = l.arbol(raiz, {
		x, nivel, separacion,
		hijos: n => hijosDe(m, n),
		tono: n => (m.segundos.includes(n.id) ? TONO_SEGUNDO : 'normal'),
		tonoArista: (padre, hijo) => (derecho.includes(padre) && derecho.includes(hijo) ? TONO_CAMINO : 'normal')
	});
	if (titulo) {
		l.rotulo(`titulo.${titulo}`, x + puestos[0].x, -ALTO_ROTULO, titulo, { clase: 'dato' });
	}
	if (pie) {
		const xs = puestos.map(p => p.x);
		const abajo = Math.max(...puestos.map(p => p.nivel)) * nivel;
		const texto = `camino derecho: ${derecho.length} ${derecho.length === 1 ? 'nodo' : 'nodos'}`;
		l.rotulo('camino', x + (Math.min(...xs) + Math.max(...xs)) / 2, abajo + 44, texto, { clase: 'dato' });
	}
}

function medir(m, raiz, separacion) {
	const puestos = colocarArbol(raiz, n => (n.hoja ? [] : hijosDe(m, n)), n => (n.hoja ? 20 : anchoNodo(n.v)), separacion);
	const medio = p => (p.nodo.hoja ? 10 : anchoNodo(p.nodo.v) / 2);
	const centro = puestos[0].x;
	return {
		x1: Math.min(...puestos.map(p => p.x - medio(p)), centro - ANCHO_ROTULO / 2),
		x2: Math.max(...puestos.map(p => p.x + medio(p)), centro + ANCHO_ROTULO / 2)
	};
}

const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);

function dibujarTrabajo(l, trabajo) {
	// Los nombres largos, como «entra −500», necesitan más sitio.
	const paso = Math.max(76, ...trabajo.map(t => t.nombre.length * 9 + 8));
	trabajo.forEach((t, i) => {
		const x = i * paso;
		l.barra({ id: t.id, v: t.v }, x, 0, { w: 34, alto: 4 + t.v * 16, texto: '' });
		l.rotulo(`${t.id}.cuantas`, x, -16 - t.v * 16, t.v, { clase: 'fuerte' });
		l.rotulo(`${t.id}.nombre`, x, 16, t.nombre.replace('-', '−'), { clase: 'dato' });
	});
	// El dibujo no salta cuando una barra crece.
	l.reserva('sitio', (trabajo.length - 1) * paso / 2, -48, trabajo.length * paso, 116);
}
