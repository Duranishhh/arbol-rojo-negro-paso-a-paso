import { ArbolBusqueda } from '../../_comun/arbol.js';

export const esRojo = n => Boolean(n && n.rojo);

/** En un hijo hay un rojo a mano si lo es él o lo es su hijo izquierdo. */
const llevaRojo = n => esRojo(n) || esRojo(n.izq);

/** Ninguno de los tres arreglos hace falta en n. */
const enRegla = n => !esRojo(n.der) && !(esRojo(n.izq) && esRojo(n.izq.izq));

/**
 * Rojo-negro inclinado a la izquierda, en su versión 2-3 (Sedgewick y Wayne).
 *
 * El color de un nodo es el del enlace que le llega de su padre. Un negro y su
 * hijo rojo equivalen a un nodo de dos valores de un árbol 2-3.
 */
export class RojoNegroInclinado extends ArbolBusqueda {
	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.colgar(valor, { rojo: true });
		if (!nuevo) {
			return;
		}
		if (nuevo === this.raiz) {
			nuevo.rojo = false;
			this.paso('insertar.raizVacia', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.rojo', { valor: nuevo, padre: nuevo.padre }, { nuevo: [nuevo] });
		this.volverInsertando(nuevo.padre);
	}

	/**
	 * Vuelve hacia la raíz mientras quede arriba un rojo que pueda molestar. En
	 * cuanto queda un negro, el resto del árbol no nota nada.
	 */
	volverInsertando(n) {
		while (enRegla(n)) {
			if (!n.rojo) {
				this.paso('volver.nada', { nodo: n, hijo: n.izq }, { encontrado: [n] }, { respuesta: 3 });
				return;
			}
			this.paso('volver.sigue', { nodo: n, hijo: n.izq, padre: n.padre }, { activo: [n] }, { respuesta: 3 });
			n = n.padre;
		}
		n = this.arreglar(n);
		if (!n.rojo) {
			this.paso('volver.para', { nodo: n }, { encontrado: [n] });
		}
		else if (n.padre) {
			this.volverInsertando(n.padre);
		}
		else {
			this.pintarRaiz();
		}
	}

	/** Los tres arreglos, siempre en este orden. Devuelve el nodo que queda arriba. */
	arreglar(n) {
		if (esRojo(n.der) && !esRojo(n.izq)) {
			this.paso('derecho.ver', { nodo: n, der: n.der }, { activo: [n], error: [n.der] }, { respuesta: 0 });
			n = this.girar(n, 'izq');
			this.paso('derecho.gira', { sube: n, baja: n.izq }, { activo: [n, n.izq] });
		}
		const seguidos = esRojo(n.izq) && esRojo(n.izq.izq);
		if (seguidos) {
			this.paso('seguidos.ver', { nodo: n, izq: n.izq, nieto: n.izq.izq }, { activo: [n], error: [n.izq, n.izq.izq] }, { respuesta: 1 });
			n = this.girar(n, 'der');
			this.paso('seguidos.gira', { sube: n, baja: n.der, otro: n.izq }, { activo: [n, n.der] });
		}
		if (esRojo(n.izq) && esRojo(n.der)) {
			this.invertir(n);
			// Tras el segundo arreglo siempre toca el tercero: no hay nada que predecir.
			this.paso('colores', { nodo: n, izq: n.izq, der: n.der }, { activo: [n, n.izq, n.der] }, seguidos ? {} : { respuesta: 2 });
		}
		return n;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		const nodo = this.buscarDeUnaVez(valor);
		if (!nodo) {
			this.localizar(valor);
			return;
		}
		if (this.quitarUnico()) {
			return;
		}
		this.paso('eliminar.empieza', { valor: nodo }, { borrar: [nodo] });
		this.enrojecerRaiz(nodo);
		this.bajarHasta(nodo);
		this.volverEliminando(this.quitar(nodo), valor);
	}

	eliminarMenor() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		if (this.quitarUnico()) {
			return;
		}
		const menor = this.menorDe(this.raiz);
		this.paso('menor.empieza', { valor: menor }, { borrar: [menor] });
		this.enrojecerRaiz(menor);
		this.volverEliminando(this.quitarMenor(this.raiz, menor), menor.v);
	}

	/** Una búsqueda corriente, sin contarla paso a paso. */
	buscarDeUnaVez(valor) {
		let n = this.raiz;
		let vistos = 1;
		while (n && n.v !== valor) {
			n = valor < n.v ? n.izq : n.der;
			vistos++;
		}
		if (n) {
			this.contar('comparaciones', vistos);
		}
		return n;
	}

	menorDe(n) {
		while (n.izq) {
			n = n.izq;
		}
		return n;
	}

	quitarUnico() {
		if (this.tamano !== 1) {
			return false;
		}
		const { v } = this.raiz;
		this.raiz = null;
		this.tamano = 0;
		this.paso('eliminar.vacio', { valor: v });
		return true;
	}

	/** El rojo que se va a ir bajando sale de la raíz, si no hay otro a mano. */
	enrojecerRaiz(objetivo) {
		const { raiz } = this;
		if (!esRojo(raiz.izq)) {
			this.pintar(raiz, true);
			this.paso('eliminar.raizRoja', { raiz }, this.marcas(objetivo, raiz));
		}
	}

	/** Baja comparando. Antes de entrar en un hijo se asegura de que lleve un rojo. */
	bajarHasta(nodo) {
		let n = this.raiz;
		while (n !== nodo) {
			const lado = nodo.v < n.v ? 'izq' : 'der';
			this.contar('comparaciones');
			this.paso(`ir.${lado}`, { valor: nodo, actual: n, hijo: n[lado] }, { borrar: [nodo], comparando: [n] });
			this.llevarRojo(n, lado, nodo);
			n = n[lado];
		}
	}

	/** Quita el valor de este nodo. Devuelve el padre de la hoja que desaparece. */
	quitar(nodo) {
		if (!nodo.izq && !nodo.der) {
			return this.quitarHoja(nodo);
		}
		if (!nodo.der) {
			this.paso('aqui.unHijo', { nodo, izq: nodo.izq }, { borrar: [nodo], activo: [nodo.izq] });
			this.pasarRojoDerecha(nodo, nodo);
			return this.quitarHoja(nodo);
		}
		this.paso('aqui.dosHijos', { nodo, der: nodo.der }, { borrar: [nodo], activo: [nodo.der] });
		this.llevarRojo(nodo, 'der', nodo);
		const sucesor = this.menorDe(nodo.der);
		const viejo = nodo.v;
		nodo.v = sucesor.v;
		this.paso('sucesor.copia', { viejo, sucesor }, { nuevo: [nodo], borrar: [sucesor] });
		return this.quitarMenor(nodo.der, sucesor, 'quitar.hoja.abajo');
	}

	/** Baja por la izquierda desde n hasta el menor y lo quita. Devuelve su padre. */
	quitarMenor(n, menor, clave) {
		while (n !== menor) {
			this.contar('visitas');
			this.paso('menor.baja', { nodo: n, hijo: n.izq }, { borrar: [menor], comparando: [n] });
			this.llevarRojo(n, 'izq', menor);
			n = n.izq;
		}
		return this.quitarHoja(menor, clave);
	}

	/** El nodo ya es rojo y no tiene hijos. */
	quitarHoja(n, clave = 'quitar.hoja') {
		const { padre } = n;
		padre[this.ladoDe(n)] = null;
		this.tamano--;
		this.paso(clave, { nodo: { texto: n.v } }, { activo: [padre] });
		return padre;
	}

	/** Repite los tres arreglos en cada nodo del camino, hasta la raíz. */
	volverEliminando(n, valor) {
		while (n) {
			n = this.arreglar(n).padre;
		}
		if (this.raiz.rojo) {
			this.pintarRaiz();
		}
		this.paso('eliminar.fin', { valor });
	}

	// ---- Llevar un rojo hacia abajo ---------------------------------------------

	/**
	 * Prepara la bajada de n a su hijo de ese lado. Al llegar aquí, n es rojo o lo
	 * es su hijo izquierdo. objetivo: el nodo que se va a quitar, para señalarlo.
	 */
	llevarRojo(n, lado, objetivo) {
		if (lado === 'der' && esRojo(n.izq)) {
			this.paso('enfrente.ver', { nodo: n, izq: n.izq }, { borrar: [objetivo], activo: [n.izq] });
			this.pasarRojoDerecha(n, objetivo);
		}
		if (llevaRojo(n[lado])) {
			return;
		}
		const hermano = lado === 'izq' ? n.der : n.izq;
		const leSobra = esRojo(hermano.izq);
		const piezas = { nodo: n, hijo: n[lado], hermano, sobra: hermano.izq };
		this.invertir(n);
		this.paso(leSobra ? 'prestar.colores' : 'fundir', piezas, this.marcas(objetivo, n, n.izq, n.der), { respuesta: leSobra ? 1 : 0 });
		if (leSobra) {
			this.prestar(n, lado, piezas, objetivo);
		}
	}

	/** El hermano cede un valor: uno sube al sitio de n, y n baja hacia el hijo. */
	prestar(n, lado, { hijo, hermano, sobra }, objetivo) {
		if (lado === 'izq') {
			this.girar(hermano, 'der');
			this.paso('prestar.gira', { sobra, hermano }, this.marcas(objetivo, sobra, hermano));
		}
		const sube = this.girar(n, lado);
		this.paso('prestar.sube', { sube, nodo: n, hijo }, this.marcas(objetivo, sube, n));
		this.invertir(sube);
		this.paso('prestar.fin', { sube, izq: sube.izq, der: sube.der, hijo }, this.marcas(objetivo, sube, sube.izq, sube.der));
	}

	pasarRojoDerecha(n, objetivo) {
		const sube = this.girar(n, 'der');
		this.paso('enfrente.gira', { sube, nodo: n }, this.marcas(objetivo, sube, n));
	}

	/** Señala lo que cambia sin perder de vista el nodo que se va a quitar. */
	marcas(objetivo, ...cambian) {
		return { borrar: [objetivo], activo: cambian.filter(n => n !== objetivo) };
	}

	// ---- Piezas ---------------------------------------------------------------

	/** Gira n hacia ese lado. El que sube toma su color y n queda en rojo. */
	girar(n, lado) {
		const sube = this.rotar(n, lado === 'izq');
		sube.rojo = n.rojo;
		n.rojo = true;
		return sube;
	}

	/** Cambia el color de un nodo y el de sus dos hijos. */
	invertir(n) {
		[n, n.izq, n.der].forEach(x => this.pintar(x, !x.rojo));
	}

	pintar(n, rojo) {
		if (n.rojo !== rojo) {
			n.rojo = rojo;
			this.contar('colores');
		}
	}

	pintarRaiz() {
		this.pintar(this.raiz, false);
		this.paso('raiz.negra', { raiz: this.raiz }, { activo: [this.raiz] });
	}

	/** Enlaces negros que hay desde n hasta un hueco. Por cualquier camino son los mismos. */
	nivel(n) {
		return n ? this.nivel(n.izq) + (esRojo(n.izq) ? 0 : 1) : 0;
	}

	detalle(n) {
		return n.rojo ? 'rojo' : 'negro';
	}
}
