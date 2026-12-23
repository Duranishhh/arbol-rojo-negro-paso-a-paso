import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 12;

/**
 * Árbol cartesiano de mínimos: de izquierda a derecha da la secuencia original y
 * ningún padre es mayor que sus hijos. Cada nodo recuerda su posición, i.
 */
export class ArbolCartesiano extends Modelo {
	crear() {
		this.valores = [];
		this.raiz = null;
		// La rama derecha entera, desde la raíz hasta el último que entró.
		this.pila = [];
		// El nodo que está buscando su sitio.
		this.nuevo = null;
		// El tramo por el que se pregunta.
		this.pedido = null;
	}

	// ---- Construir ------------------------------------------------------------

	construir({ valores }) {
		this.crear();
		this.valores = valores.map(v => this.dato(v));
		this.paso('construir.valores', { cuantos: valores.length });
		this.valores.forEach((_, i) => this.colocar(i));
		this.paso('construir.fin', { raiz: this.raiz, cuantos: valores.length, salidas: this.cuenta.desapilados || 0 }, { encontrado: [this.raiz] });
	}

	agregar({ valor }) {
		if (this.valores.length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		this.valores.push(this.dato(valor));
		this.colocar(this.valores.length - 1);
	}

	/** Mete en el árbol el valor de la posición i, que es el último hasta ahora. */
	colocar(i) {
		const dato = this.valores[i];
		const nuevo = { id: this.id(), v: dato.v, i, izq: null, der: null, desde: dato.id };
		if (!this.raiz) {
			this.raiz = nuevo;
			this.contar('enlaces');
			this.apilar(nuevo);
			this.paso('primero', { nuevo }, { nuevo: [nuevo] });
			return;
		}
		const fuera = this.sacarMayores(nuevo);
		if (fuera.length === 0) {
			this.colgarDeLaCima(nuevo);
			return;
		}
		nuevo.izq = fuera.at(-1);
		this.contar('enlaces');
		this.paso('izquierda', { nuevo, ultimo: fuera.at(-1), primero: fuera[0], salidos: fuera.length }, { activo: [nuevo, `${nuevo.id}.izq`] }, fuera[0].v === fuera.at(-1).v ? {} : { respuesta: 1 });
		this.ocuparElHueco(nuevo);
	}

	/** Saca de la pila a los mayores que el nuevo. Los iguales se quedan. */
	sacarMayores(nuevo) {
		const fuera = [];
		while (this.pila.length > 0 && this.pila.at(-1).v > nuevo.v) {
			this.nuevo = nuevo;
			const cima = this.pila.pop();
			this.contar('comparaciones');
			this.contar('desapilados');
			this.paso(fuera.length === 0 ? 'saca' : 'sacaOtro', { nuevo, cima }, { activo: [nuevo], comparando: [cima] }, { respuesta: 0 });
			fuera.push(cima);
		}
		if (this.pila.length > 0) {
			this.contar('comparaciones');
			if (fuera.length > 0) {
				const cima = this.pila.at(-1);
				this.paso('para', { nuevo, cima }, { activo: [nuevo], comparando: [cima] }, { respuesta: 1 });
			}
		}
		return fuera;
	}

	/** No ha salido nadie: el nuevo alarga la rama derecha. */
	colgarDeLaCima(nuevo) {
		const cima = this.pila.at(-1);
		cima.der = nuevo;
		this.contar('enlaces');
		this.apilar(nuevo);
		this.paso(cima.v === nuevo.v ? 'empate' : 'directo', { nuevo, cima }, { nuevo: [nuevo], activo: [`${cima.id}.der`] }, { respuesta: 1 });
	}

	/** El nuevo se queda donde estaba el último que salió. */
	ocuparElHueco(nuevo) {
		const cima = this.pila.at(-1);
		this.nuevo = null;
		this.contar('enlaces');
		if (cima) {
			cima.der = nuevo;
		}
		else {
			this.raiz = nuevo;
		}
		this.apilar(nuevo);
		this.paso(cima ? 'hueco' : 'raizNueva', { nuevo, cima, ultimo: nuevo.izq }, { nuevo: [nuevo], activo: [cima && `${cima.id}.der`] });
	}

	apilar(n) {
		this.pila.push(n);
		this.contar('apilados');
	}

	// ---- El menor de un tramo -------------------------------------------------

	/**
	 * Por posición es un árbol de búsqueda: se baja hasta el primer nodo que cae
	 * dentro del tramo, que es el ancestro común más bajo de sus dos extremos.
	 */
	minimo({ desde, hasta }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const [a, b] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		this.pedido = { desde: a, hasta: b };
		this.paso(a === b ? 'minimo.una' : 'minimo.pedido', { desde: a, hasta: b });
		const tramo = a === b ? `es solo la posición ${a}` : `va de la posición ${a} a la ${b}`;
		const descartado = [];
		let n = this.raiz;
		while (n.i < a || n.i > b) {
			const seVaALaIzquierda = n.i > b;
			this.contar('visitas');
			descartado.push(n, ...this.nodos(seVaALaIzquierda ? n.der : n.izq));
			this.paso(seVaALaIzquierda ? 'minimo.izq' : 'minimo.der', { nodo: n, posicion: n.i, tramo }, { descartado, activo: [n] }, { respuesta: seVaALaIzquierda ? 1 : 2 });
			n = seVaALaIzquierda ? n.izq : n.der;
		}
		this.contar('visitas');
		const dato = this.valores[n.i];
		this.paso('minimo.fin', { nodo: n, posicion: n.i, tramo, cuantos: b - a + 1 }, { descartado, encontrado: [n, dato] }, { respuesta: 0 });
		this.pedido = null;
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	/** Los nodos de n para abajo, de izquierda a derecha. */
	nodos(n = this.raiz) {
		return n ? [...this.nodos(n.izq), n, ...this.nodos(n.der)] : [];
	}

	ramaDerecha() {
		const rama = [];
		for (let n = this.raiz; n; n = n.der) {
			rama.push(n);
		}
		return rama;
	}

	/** Los que llegará a haber en la pila a la vez, para guardarles sitio en el dibujo. */
	sitioEnPila() {
		const pila = [];
		let mas = 0;
		for (const { v } of this.valores) {
			while (pila.length > 0 && pila.at(-1) > v) {
				pila.pop();
			}
			pila.push(v);
			mas = Math.max(mas, pila.length);
		}
		return mas;
	}

	altura(n = this.raiz) {
		return n ? 1 + Math.max(this.altura(n.izq), this.altura(n.der)) : 0;
	}

	describir() {
		if (!this.raiz) {
			return this.valores.length ? `Secuencia ${this.valores.map(d => d.v).join(', ')}. Árbol vacío.` : 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = [n.izq && `a la izquierda, ${decir(n.izq)}`, n.der && `a la derecha, ${decir(n.der)}`].filter(Boolean);
			return n.v + (hijos.length ? ` (${hijos.join('; ')})` : '');
		};
		return `Secuencia ${this.valores.map(d => d.v).join(', ')}. Raíz ${decir(this.raiz)}. En la pila, de base a cima: ${this.pila.map(n => n.v).join(', ') || 'nadie'}.`;
	}
}
