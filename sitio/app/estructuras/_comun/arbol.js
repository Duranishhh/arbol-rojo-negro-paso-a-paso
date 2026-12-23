// Base de los árboles binarios de búsqueda: bajar comparando, buscar, recorrer,
// girar y dibujar. Cada árbol equilibrado hereda y añade cómo se arregla.
//
// Los iguales van a la derecha al insertar. Como un giro puede llevarlos a la
// izquierda, la regla que siempre se cumple es la del orden al leerlo.

import { Modelo } from '../../nucleo/modelo.js';
import { numero, presente } from '../../nucleo/definir.js';

export const MAXIMO = 31;

export class ArbolBusqueda extends Modelo {
	crear() {
		this.raiz = null;
		this.tamano = 0;
	}

	/** Las subclases añaden sus campos (altura, color, prioridad...). */
	nodo(v, extra = {}) {
		return { id: this.id(), v, izq: null, der: null, padre: null, ...extra };
	}

	// ---- Bajar ----------------------------------------------------------------

	/**
	 * Baja comparando hasta un hueco y cuelga ahí el nodo, sin contarlo: el paso
	 * que lo explica es de cada árbol. Devuelve null si no cabe.
	 */
	colgar(valor, extra) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return null;
		}
		let padre = null;
		let lado = null;
		for (let n = this.raiz; n; n = n[lado]) {
			padre = n;
			lado = this.comparar(valor, n);
		}
		const nuevo = this.nodo(valor, extra);
		this.enganchar(padre, lado, nuevo);
		this.tamano++;
		return nuevo;
	}

	/** Un paso de la bajada. Devuelve el lado por el que se sigue. */
	comparar(valor, n) {
		this.contar('comparaciones');
		const izquierda = valor < n.v;
		this.paso(izquierda ? 'bajar.izq' : 'bajar.der', { valor, actual: n }, { comparando: [n] }, { respuesta: izquierda ? 0 : 1 });
		return izquierda ? 'izq' : 'der';
	}

	/** Devuelve el nodo con ese valor, o null contando que no está. */
	localizar(valor) {
		if (!this.raiz) {
			this.paso('vacio');
			return null;
		}
		let n = this.raiz;
		while (n) {
			if (n.v === valor) {
				this.contar('comparaciones');
				return n;
			}
			n = n[this.comparar(valor, n)];
		}
		this.paso('buscar.no', { valor });
		return null;
	}

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { nodo: n, veces: this.cuenta.comparaciones }, { encontrado: [n] });
		}
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		const vistos = [];
		for (const n of this.nodos()) {
			// La copia nace sobre el nodo y viaja hasta la salida.
			this.salida.push({ id: `s${n.id}`, v: n.v, desde: `/${n.id}` });
			this.contar('visitas');
			this.paso(n.izq ? 'recorrer.visita' : 'recorrer.directo', { nodo: n }, { visitado: vistos, activo: [n] });
			vistos.push(n);
		}
		this.paso('recorrer.fin', {}, { visitado: vistos });
		this.salida = null;
	}

	vaciar() {
		this.crear(this.parametros);
		this.paso('vaciar');
	}

	// ---- Enlaces --------------------------------------------------------------

	/** Gira sobre n: hacia la izquierda sube su hijo derecho, y al revés. */
	rotar(n, haciaIzquierda) {
		const [sube, baja] = haciaIzquierda ? ['der', 'izq'] : ['izq', 'der'];
		const hijo = n[sube];
		const { padre } = n;
		const lado = this.ladoDe(n);
		n[sube] = hijo[baja];
		if (n[sube]) {
			n[sube].padre = n;
		}
		hijo[baja] = n;
		n.padre = hijo;
		this.enganchar(padre, lado, hijo);
		this.contar('rotaciones');
		return hijo;
	}

	/** Cuelga hijo (o nada) de padre; sin padre, pasa a ser la raíz. */
	enganchar(padre, lado, hijo) {
		if (hijo) {
			hijo.padre = padre;
		}
		if (padre) {
			padre[lado] = hijo;
		}
		else {
			this.raiz = hijo;
		}
	}

	ladoDe(n) {
		return n.padre && n.padre.izq === n ? 'izq' : 'der';
	}

	// ---- Consultas ------------------------------------------------------------

	/** Nodos de menor a mayor. */
	nodos(n = this.raiz) {
		return n && !n.hoja ? [...this.nodos(n.izq), n, ...this.nodos(n.der)] : [];
	}

	valores() {
		return this.nodos().map(n => n.v);
	}

	altura(n = this.raiz) {
		return n && !n.hoja ? 1 + Math.max(this.altura(n.izq), this.altura(n.der)) : 0;
	}

	/** Lo que se dice de cada nodo en describir(). */
	detalle() {
		return '';
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = [n.izq, n.der].filter(h => h && !h.hoja).map(decir);
			const detalle = this.detalle(n);
			return `${n.v}${detalle ? ` ${detalle}` : ''}${hijos.length ? ` (${hijos.join('; ')})` : ''}`;
		};
		return `Raíz ${decir(this.raiz)}.`;
	}
}

// ---- Piezas para index.js y textos.js -----------------------------------------

export const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);

export const operacionesArbol = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero()] },
	buscar: { titulo: 'Buscar', campos: [presente(m => m.valores())] },
	eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores())], frecuencia: 8 },
	recorrer: { titulo: 'Recorrer en orden', ayuda: 'Visita todos los valores de menor a mayor' },
	vaciar: { titulo: 'Vaciar' }
};

export const reglaOrden = {
	texto: 'Leídos de izquierda a derecha, los valores salen en orden.',
	revisar: m => {
		const nodos = m.nodos();
		const mal = nodos.filter((n, i) => i > 0 && nodos[i - 1].v > n.v);
		return mal.length === 0 || mal;
	}
};

export const casosLimiteArbol = [
	[...insertar(5), ['eliminar', { valor: 5 }], ['eliminar', { valor: 5 }], ['recorrer', {}], ['buscar', { valor: 1 }]],
	Array.from({ length: MAXIMO + 1 }, (_, i) => ['insertar', { valor: i }])
];

const LADO = { t: '¿Por dónde sigue {valor}?', opciones: ['Por la izquierda', 'Por la derecha'] };

export const textosArbol = {
	'vacio': { t: 'El árbol está vacío.' },
	'vaciar': { t: 'Se quitan todos los nodos: la raíz pasa a ser nula.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. Haz sitio antes de añadir otro.' },
	'bajar.izq': { t: '{valor} es menor que {actual}: seguimos por la izquierda.', pregunta: LADO },
	'bajar.der': { t: '{valor} no es menor que {actual}: seguimos por la derecha.', pregunta: LADO },
	'buscar.si': { t: '{nodo} está en el árbol. Comparaciones: {veces}.' },
	'buscar.no': { t: 'Aquí ya no hay nadie: {valor} no está en el árbol.' },
	'recorrer.directo': { t: 'A la izquierda de {nodo} no hay nadie: le toca a él.' },
	'recorrer.visita': { t: 'Ya ha salido todo lo que hay a su izquierda: le toca a {nodo}.' },
	'recorrer.fin': { t: 'Los valores han salido de menor a mayor, sin ordenar nada.' }
};

/** Dibuja el árbol y, si se está recorriendo, la salida. Admite las opciones de l.arbol(). */
export function dibujarArbol(l, m, opciones = {}) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	l.arbol(m.raiz, opciones);
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}
