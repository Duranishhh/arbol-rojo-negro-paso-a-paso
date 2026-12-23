import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAXIMO = 20;

/**
 * Montículo de Fibonacci de mínimos, como en CLRS. «raices» es la lista circular
 * de raíces, escrita empezando por una cualquiera; los nuevos entran al final.
 *
 * El libro deja la marca a un hijo que sube a raíz al sacar el mínimo y se la
 * quita al volver a colgarlo. En una raíz la marca no hace nada, así que aquí se
 * quita al subir: el resultado es el mismo y ninguna raíz está marcada.
 */
export class MonticuloFibonacci extends Modelo {
	crear() {
		this.raices = [];
		this.minimo = null;
		this.tamano = 0;
		// Solo mientras se unen raíces: qué raíz hay apuntada en cada grado.
		this.grados = null;
		// Solo mientras llega otro montículo: { raices, minimo }.
		this.otro = null;
	}

	// ---- Operaciones ----------------------------------------------------------

	insertar({ valor }) {
		if (!this.caben(1)) {
			return;
		}
		const nuevo = this.nodo(valor);
		this.raices.push(nuevo);
		this.tamano++;
		this.contar('enlaces');
		this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
		this.compararConMinimo(nuevo);
	}

	unir({ valores }) {
		if (!this.caben(valores.length)) {
			return;
		}
		const raices = valores.map(v => this.nodo(v));
		const minimo = laMenor(raices);
		this.otro = { raices, minimo };
		this.paso('unir.llega', { cuantos: raices.length, minimo }, { activo: [minimo] });
		const estabaVacio = this.raices.length === 0;
		this.raices.push(...raices);
		this.tamano += raices.length;
		this.otro = null;
		this.contar('enlaces');
		this.paso(estabaVacio ? 'unir.vacio' : 'unir.encadena', { primero: raices[0] }, { activo: [raices[0]] });
		this.compararConMinimo(minimo);
	}

	consultar() {
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		this.contar('accesos');
		this.paso('consultar', { minimo: this.minimo }, { encontrado: [this.minimo] });
	}

	extraer() {
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		this.paso('extraer.sale', { minimo: this.minimo }, { borrar: [this.minimo] });
		this.quitarMinimo();
	}

	disminuir({ valor, nuevo }) {
		const nodo = this.localizar(valor);
		if (!nodo) {
			this.paso('noEsta', { valor });
			return;
		}
		if (nuevo >= valor) {
			this.paso('disminuir.noMenor', { valor: nodo, nuevo }, { activo: [nodo] });
			return;
		}
		nodo.v = nuevo;
		this.paso('disminuir.cambia', { antes: valor, valor: nodo }, { activo: [nodo] });
		this.soltar(nodo);
		if (!nodo.padre) {
			this.compararConMinimo(nodo);
		}
	}

	/** Como en el libro: bajarlo a −∞ y sacar el mínimo. */
	eliminar({ valor }) {
		const nodo = this.localizar(valor);
		if (!nodo) {
			this.paso('noEsta', { valor });
			return;
		}
		nodo.v = -Infinity;
		this.paso('eliminar.infinito', { valor, infinito: nodo }, { activo: [nodo] });
		this.soltar(nodo);
		this.minimo = nodo;
		this.paso('eliminar.sale', { infinito: nodo, valor: { texto: valor } }, { borrar: [nodo] });
		this.quitarMinimo();
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- El puntero al mínimo ---------------------------------------------------

	/** Una raíz nueva o más pequeña: basta compararla con el mínimo de antes. */
	compararConMinimo(nodo) {
		const antes = this.minimo;
		if (!antes) {
			this.minimo = nodo;
			this.paso('minimo.primero', { nodo }, { encontrado: [nodo] });
			return;
		}
		if (antes === nodo) {
			this.paso('minimo.yaEra', { nodo }, { encontrado: [nodo] });
			return;
		}
		this.contar('comparaciones');
		if (nodo.v < antes.v) {
			this.minimo = nodo;
			this.paso('minimo.cambia', { nodo, antes }, { encontrado: [nodo], comparando: [antes] });
		}
		else {
			this.paso('minimo.sigue', { nodo, antes }, { encontrado: [antes], comparando: [nodo] });
		}
	}

	// ---- Sacar el mínimo ----------------------------------------------------------

	/** Los hijos suben a la lista de raíces, en el sitio que deja su padre. */
	quitarMinimo() {
		const { v, hijos } = this.minimo;
		hijos.forEach(h => {
			h.padre = null;
			h.marcado = false;
		});
		this.raices.splice(this.raices.indexOf(this.minimo), 1, ...hijos);
		this.contar('enlaces', hijos.length + 1);
		this.minimo = null;
		this.tamano--;
		const sale = { texto: v };
		if (this.raices.length === 0) {
			this.paso('extraer.ultimo', { sale });
			return;
		}
		if (hijos.length === 0) {
			this.paso('extraer.sinHijos', { sale });
		}
		else if (hijos.length === 1) {
			this.paso('extraer.unHijo', { sale, hijo: hijos[0] }, { activo: hijos });
		}
		else {
			this.paso('extraer.hijos', { sale, hijos: enumerar(hijos.map(h => h.v)) }, { activo: hijos });
		}
		this.consolidar();
	}

	/** Une raíces del mismo grado hasta que todas lo tengan distinto. */
	consolidar() {
		if (this.raices.length > 1) {
			this.grados = Array(gradoMaximo(this.tamano) + 1).fill(null);
			this.paso('consolidar.empieza', { cuantas: this.raices.length });
			// Se recorre una copia: la lista cambia mientras tanto.
			for (const raiz of [...this.raices]) {
				this.colocar(raiz);
			}
		}
		this.minimo = laMenor(this.raices);
		this.contar('comparaciones', this.raices.length - 1);
		this.grados = null;
		this.paso(this.raices.length > 1 ? 'consolidar.minimo' : 'consolidar.sola', { minimo: this.minimo }, { encontrado: [this.minimo] });
	}

	/** Apunta una raíz en la casilla de su grado; si está ocupada, une y repite. */
	colocar(raiz) {
		let grado = raiz.hijos.length;
		while (this.grados[grado]) {
			const otra = this.grados[grado];
			this.contar('comparaciones');
			const [arriba, abajo] = otra.v < raiz.v ? [otra, raiz] : [raiz, otra];
			const clave = otra.v === raiz.v ? 'consolidar.empate' : 'consolidar.choca';
			this.paso(clave, { raiz, otra, grado, arriba }, { comparando: [raiz, otra, `g[${grado}]`] }, { respuesta: 1 });
			this.colgar(abajo, arriba);
			this.grados[grado] = null;
			this.paso('consolidar.une', { arriba, abajo, grado, siguiente: grado + 1 }, { activo: [arriba] });
			raiz = arriba;
			grado++;
		}
		this.grados[grado] = raiz;
		this.paso('consolidar.apunta', { raiz, grado }, { activo: [raiz, `g[${grado}]`] }, { respuesta: 0 });
	}

	colgar(abajo, arriba) {
		this.raices.splice(this.raices.indexOf(abajo), 1);
		abajo.padre = arriba;
		abajo.marcado = false;
		arriba.hijos.unshift(abajo);
		this.contar('enlaces');
		this.contar('uniones');
	}

	// ---- Cortar -------------------------------------------------------------------

	/** Si el nodo ya no puede estar bajo su padre, se corta, y quizá alguno más. */
	soltar(nodo) {
		const { padre } = nodo;
		if (!padre) {
			this.paso('disminuir.raiz', { nodo }, { activo: [nodo] });
			return;
		}
		this.contar('comparaciones');
		if (nodo.v >= padre.v) {
			this.paso('disminuir.vale', { nodo, padre }, { comparando: [nodo, padre] }, { respuesta: 1 });
			return;
		}
		this.paso('disminuir.rompe', { nodo, padre }, { comparando: [nodo, padre] }, { respuesta: 0 });
		this.cortar(nodo);
		this.paso('corte.hecho', { nodo, padre }, { activo: [nodo] });
		this.cortarEnCascada(padre);
	}

	/** El que acaba de perder un hijo: a la primera se marca, a la segunda se corta. */
	cortarEnCascada(nodo) {
		while (nodo.padre && nodo.marcado) {
			const { padre } = nodo;
			this.cortar(nodo);
			this.paso('cascada.corta', { nodo, padre }, { activo: [nodo] }, { respuesta: 1 });
			nodo = padre;
		}
		if (nodo.padre) {
			nodo.marcado = true;
			this.paso('cascada.marca', { nodo, padre: nodo.padre }, { activo: [nodo] }, { respuesta: 0 });
		}
		else {
			this.paso('cascada.raiz', { nodo }, { activo: [nodo] }, { respuesta: 2 });
		}
	}

	cortar(nodo) {
		nodo.padre.hijos = nodo.padre.hijos.filter(h => h !== nodo);
		nodo.padre = null;
		nodo.marcado = false;
		this.raices.push(nodo);
		this.contar('enlaces');
		this.contar('cortes');
	}

	// ---- Piezas -------------------------------------------------------------------

	nodo(v) {
		return { id: this.id(), v, padre: null, hijos: [], marcado: false };
	}

	caben(cuantos) {
		const si = this.tamano + cuantos <= MAXIMO;
		if (!si) {
			this.paso('lleno', { maximo: MAXIMO, cuantos, tamano: this.tamano });
		}
		return si;
	}

	localizar(valor) {
		return this.nodos().find(n => n.v === valor) || null;
	}

	/** Todos los nodos, árbol por árbol. */
	nodos() {
		return [...this.raices, ...(this.otro?.raices || [])].flatMap(nodosDe);
	}

	valores() {
		return this.nodos().map(n => n.v);
	}

	/** Trabajo aplazado, tal como lo mide el análisis: raíces + 2 · marcados. */
	deuda() {
		const marcados = this.nodos().filter(n => n.marcado).length;
		return { raices: this.raices.length, marcados, total: this.raices.length + 2 * marcados };
	}

	describir() {
		if (this.raices.length === 0) {
			return 'Montículo de Fibonacci vacío.';
		}
		const decir = n => `${n.v}${n.marcado ? ' marcado' : ''}${n.hijos.length ? ` (${n.hijos.map(decir).join(', ')})` : ''}`;
		return `Valores: ${this.tamano}. ${this.minimo ? `Mínimo: ${this.minimo.v}. ` : ''}Raíces: ${this.raices.map(decir).join('; ')}.`;
	}
}

/** El nodo y todos los que cuelgan de él. */
export const nodosDe = nodo => [nodo, ...nodo.hijos.flatMap(nodosDe)];

const laMenor = nodos => nodos.reduce((menor, n) => (n.v < menor.v ? n : menor));

/** Los nodos que tiene, como poco, un árbol cuya raíz tiene ese grado: 1, 2, 3, 5, 8… */
export function nodosMinimos(grado) {
	let [uno, dos] = [1, 2];
	for (let k = 0; k < grado; k++) {
		[uno, dos] = [dos, uno + dos];
	}
	return uno;
}

/** El mayor grado posible con n nodos: el último cuyo árbol más pequeño cabe. */
export function gradoMaximo(n) {
	let grado = 0;
	while (nodosMinimos(grado + 1) <= n) {
		grado++;
	}
	return grado;
}
