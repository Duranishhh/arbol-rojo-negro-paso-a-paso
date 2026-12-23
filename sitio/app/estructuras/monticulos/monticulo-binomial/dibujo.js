import { colocarArbol } from '../../../vista/disposicion.js';
import { NODO } from '../../../vista/medidas.js';

const CIFRA = 25;
// Cada montículo que entra en la suma lleva su color, y sus cifras el mismo.
const TONO_OTRO = 'd';
const TONO_LLEVADA = 'a';
// Separación entre hermanos, entre árboles y a los lados de cada columna.
const HOLGADO = { hermanos: 14, arboles: 20, margen: 30, minimo: 62 };
const APRETADO = { hermanos: 8, arboles: 14, margen: 18, minimo: 46 };

/** Una columna por orden, de mayor a menor como las cifras de un número. */
export function dibujar(l, m) {
	const columnas = medirColumnas(m, l.estrecho ? APRETADO : HOLGADO);
	const filas = m.suma ? filasDeLaSuma(m.suma) : [{ nombre: 'total', titulo: `${m.tamano} en binario`, cifras: columnas.map(c => (m.arboles[c.orden] ? 1 : 0)).reverse() }];
	const abajo = dibujarCifras(l, columnas, filas);
	dibujarArboles(l, columnas, abajo + 42);
	if (m.tamano === 0 && !m.suma) {
		l.nulo('vacio', 0, abajo + 40, { texto: 'ningún árbol' });
	}
}

/** Qué árboles hay en cada columna y cuánto ocupa. Se reparten centradas en 0. */
function medirColumnas(m, hueco) {
	const cuantas = m.suma ? m.suma.columnas : Math.max(1, m.arboles.length);
	const columnas = Array.from({ length: cuantas }, (_, i) => {
		const orden = cuantas - 1 - i;
		const arboles = [
			[m.arboles[orden], 'normal'],
			[m.otro?.[orden], TONO_OTRO],
			[m.acarreo?.hijos.length === orden ? m.acarreo : null, TONO_LLEVADA]
		].filter(([raiz]) => raiz).map(([raiz, tono]) => medirArbol(raiz, tono, hueco.hermanos));
		const ocupan = arboles.reduce((suma, a) => suma + a.x2 - a.x1, 0) + (arboles.length - 1) * hueco.arboles;
		return { orden, arboles, ocupan, separacion: hueco.arboles, w: Math.max(hueco.minimo, ocupan + hueco.margen) };
	});
	let x = -columnas.reduce((suma, c) => suma + c.w, 0) / 2;
	for (const c of columnas) {
		c.x = x + c.w / 2;
		x += c.w;
	}
	return columnas;
}

function medirArbol(raiz, tono, hermanos) {
	const puestos = colocarArbol(raiz, n => n.hijos, () => NODO, hermanos);
	const xs = puestos.map(p => p.x);
	return { puestos, tono, x1: Math.min(...xs) - NODO / 2, x2: Math.max(...xs) + NODO / 2 };
}

// ---- Las cifras -------------------------------------------------------------------

function filasDeLaSuma({ cifras, titulos, cuantos, llevadas, resultado, total }) {
	return [
		{ nombre: 'llevadas', titulo: 'me llevo', cifras: llevadas, tono: TONO_LLEVADA },
		{ nombre: 'uno', titulo: `${titulos[0]}: ${cuantos[0]}`, cifras: cifras[0] },
		{ nombre: 'otro', titulo: `${titulos[1]}: ${cuantos[1]}`, cifras: cifras[1], tono: TONO_OTRO },
		{ nombre: 'total', titulo: `suma: ${total}`, cifras: resultado }
	];
}

/** Devuelve hasta dónde baja. La fila del total queda siempre junto a los árboles. */
function dibujarCifras(l, columnas, filas) {
	const izquierda = columnas[0].x - columnas[0].w / 2 - 12;
	const y = i => (i - filas.length + 1) * CIFRA;
	filas.forEach(({ nombre, titulo, cifras, tono }, i) => {
		l.rotulo(`titulo.${nombre}`, izquierda, y(i), titulo, { ancla: 'fin', clase: nombre === 'total' ? 'fuerte' : 'dato' });
		for (const { orden, x, w } of columnas) {
			const cifra = cifras[orden];
			l.casilla(`${nombre}[${orden}]`, x, y(i), { w, h: CIFRA, texto: cifra ?? undefined, lados: 'ninguno', tono: cifra ? tono ?? 'normal' : 'vacio' });
		}
	});
	const cabecera = y(0) - CIFRA / 2 - 12;
	l.rotulo('titulo.orden', izquierda, cabecera - 20, 'orden', { ancla: 'fin', clase: 'dato' });
	l.rotulo('titulo.nodos', izquierda, cabecera, 'nodos', { ancla: 'fin', clase: 'dato' });
	columnas.forEach(({ orden, x }) => {
		l.rotulo(`orden${orden}`, x, cabecera - 20, orden, { clase: 'fuerte' });
		l.rotulo(`nodos${orden}`, x, cabecera, 2 ** orden, { clase: 'dato' });
	});
	return CIFRA / 2;
}

// ---- Los árboles -------------------------------------------------------------------

function dibujarArboles(l, columnas, arriba) {
	const hondo = Math.max(0, ...columnas.flatMap(c => c.arboles.flatMap(a => a.puestos.map(p => p.nivel))));
	// En los árboles anchos hace falta más caída para que un enlace no roce a los hermanos.
	const salto = columnas.length > 4 ? 72 : 58;
	columnas.slice(1).forEach(({ orden, x, w }) => {
		// Las columnas siguen hacia abajo: así se ve de cuál es cada árbol.
		l.linea(`entre${orden}`, x - w / 2, arriba - 32, x - w / 2, arriba + hondo * salto + 30, { tono: 'tenue' });
	});
	for (const columna of columnas) {
		let borde = columna.x - columna.ocupan / 2;
		for (const { puestos, tono, x1, x2 } of columna.arboles) {
			for (const { nodo, x, nivel, padre } of puestos) {
				const [cx, cy] = [borde - x1 + x, arriba + nivel * salto];
				l.nodo(nodo.id, cx, cy, { tono });
				l.valor(nodo.dato, cx, cy, { w: 40, h: 40, forma: 'circulo' });
				if (padre) {
					l.arista(`${nodo.id}.padre`, padre.id, nodo.id, { flecha: false });
				}
			}
			borde += x2 - x1 + columna.separacion;
		}
	}
}
