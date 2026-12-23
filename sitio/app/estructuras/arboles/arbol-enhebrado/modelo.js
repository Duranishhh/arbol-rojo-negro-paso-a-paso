import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 15;

/** Se pregunta cuál de los dos es, salvo que valgan lo mismo. «Correcta» es el lugar de la buena. */
export const elegirEntre = (uno, otro, correcta) => (uno.v === otro.v ? {} : { respuesta: correcta });

/**
 * Árbol binario de búsqueda en el que el enlace derecho puede ser dos cosas: un
 * hijo o, si la marca «hilo» está puesta, un atajo al siguiente en orden.
 */
export class ArbolConHilos extends Modelo {
	crear() {
		this.raiz = null;
		// Un nodo que aún no cuelga del árbol, o que acaba de soltarse, y su hueco.
		this.suelto = null;
		this.salida = null;
		this.actual = null;
	}

	// ---- Bajar ----------------------------------------------------------------

	/** El hijo de ese lado. Un hilo no es un hijo. */
	hijo(n, lado) {
		return lado === 'der' && n.hilo ? null : n[lado];
	}

	comparar(valor, n) {
		this.contar('comparaciones');
		const izquierda = valor < n.v;
		this.paso(izquierda ? 'bajar.izq' : 'bajar.der', { valor, actual: n }, { comparando: [n] }, { respuesta: izquierda ? 0 : 1 });
		return izquierda ? 'izq' : 'der';
	}

	/** Baja comparando hasta el hueco que le toca a un valor. */
	buscarHueco(valor) {
		let n = this.raiz;
		for (;;) {
			const lado = this.comparar(valor, n);
			const hijo = this.hijo(n, lado);
			if (!hijo) {
				return { padre: n, lado };
			}
			n = hijo;
		}
	}

	cabeOtro() {
		const cabe = this.nodos().length < MAXIMO;
		if (!cabe) {
			this.paso('lleno', { maximo: MAXIMO });
		}
		return cabe;
	}

	// ---- Recorrer -------------------------------------------------------------

	/** El valor sale; el nodo se queda donde está. */
	sacar(n) {
		this.salida.push({ id: `s-${n.id}`, v: n.v, desde: `/${n.id}` });
		this.actual = n.id;
		this.contar('visitas');
	}

	yaSalidos() {
		return this.salida.map(s => s.id.slice(2));
	}

	/** Baja por la izquierda desde n hasta el fondo. Devuelve el último y los enlaces usados. */
	bajarIzquierda(n) {
		const camino = [];
		while (n.izq) {
			camino.push(`${n.id}.izq`);
			n = n.izq;
			this.contar('saltos');
		}
		return { ultimo: n, camino };
	}

	// ---- Consultas ------------------------------------------------------------

	/** Los nodos de n para abajo, en orden, bajando solo por hijos de verdad. */
	nodos(n = this.raiz) {
		return n ? [...this.nodos(n.izq), n, ...this.nodos(this.hijo(n, 'der'))] : [];
	}

	valores() {
		return this.nodos().map(n => n.v);
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = [n.izq && `a la izquierda, ${decir(n.izq)}`, this.hijo(n, 'der') && `a la derecha, ${decir(n.der)}`].filter(Boolean);
			return n.v + (hijos.length ? ` (${hijos.join('; ')})` : '');
		};
		const hilos = this.nodos().filter(n => n.hilo && n.der).map(n => `de ${n.v} a ${n.der.v}`);
		return `Raíz ${decir(this.raiz)}.${hilos.length ? ` Hilos: ${hilos.join(', ')}.` : ''}${this.salida ? ` ${this.describirSalida()}` : ''}`;
	}

	describirSalida() {
		return this.salida.length ? `Han salido: ${this.salida.map(s => s.v).join(', ')}.` : 'Aún no ha salido nadie.';
	}
}

/** Enhebrado por la derecha: ningún enlace derecho se desperdicia. */
export class EnhebradoDerecha extends ArbolConHilos {
	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (!this.cabeOtro()) {
			return;
		}
		const nuevo = { id: this.id(), v: valor, izq: null, der: null, hilo: true };
		if (!this.raiz) {
			this.raiz = nuevo;
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		const { padre, lado } = this.buscarHueco(valor);
		this.suelto = { nodo: nuevo, padre, lado };
		if (lado === 'izq') {
			this.colgarIzquierda(padre, nuevo);
		}
		else {
			this.colgarDerecha(padre, nuevo);
		}
	}

	colgarIzquierda(padre, nuevo) {
		nuevo.der = padre;
		this.contar('enlaces');
		this.paso('insertar.hiloAlPadre', { valor: nuevo, padre }, { nuevo: [nuevo], activo: [`${nuevo.id}.der`] });
		this.enganchar(padre, 'izq', nuevo);
		this.paso('insertar.cuelgaIzq', { valor: nuevo, padre }, { nuevo: [nuevo], activo: [`${padre.id}.izq`] });
	}

	/** Primero hereda el hilo y después se cuelga: al revés, el hilo se perdería. */
	colgarDerecha(padre, nuevo) {
		const destino = padre.der;
		nuevo.der = destino;
		this.contar('enlaces');
		this.paso(destino ? 'insertar.hereda' : 'insertar.heredaFin', { valor: nuevo, padre, destino }, { nuevo: [nuevo], activo: [`${nuevo.id}.der`] }, destino ? { respuesta: 1 } : {});
		this.enganchar(padre, 'der', nuevo);
		this.paso('insertar.cuelgaDer', { valor: nuevo, padre }, { nuevo: [nuevo], activo: [`${padre.id}.der`] });
	}

	/** Cuelga un hijo de verdad (o nada, por la izquierda). Sin padre, es la raíz. */
	enganchar(padre, lado, hijo) {
		this.suelto = null;
		this.contar('enlaces');
		if (!padre) {
			this.raiz = hijo;
			return;
		}
		padre[lado] = hijo;
		if (lado === 'der') {
			padre.hilo = false;
		}
	}

	// ---- Siguiente y recorrido ------------------------------------------------

	siguiente({ nodo }) {
		const n = this.nodos().find(x => x.id === nodo);
		if (!n) {
			this.paso('vacio');
			return;
		}
		const enlace = `${n.id}.der`;
		if (n.der) {
			this.contar('saltos');
		}
		if (n.hilo) {
			this.paso(n.der ? 'siguiente.hilo' : 'siguiente.ninguno', { nodo: n, sig: n.der }, { activo: [n, enlace], encontrado: [n.der] });
			return;
		}
		const hijo = n.der;
		if (!hijo.izq) {
			this.paso('siguiente.hijoSolo', { nodo: n, hijo }, { activo: [n, enlace], encontrado: [hijo] });
			return;
		}
		this.paso('siguiente.hijo', { nodo: n, hijo }, { activo: [n, hijo, enlace] });
		const { ultimo, camino } = this.bajarIzquierda(hijo);
		this.paso('siguiente.abajo', { nodo: n, hijo, sig: ultimo }, { activo: [n, ...camino], encontrado: [ultimo] }, elegirEntre(hijo, ultimo, 0));
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		const { ultimo, camino } = this.bajarIzquierda(this.raiz);
		let n = ultimo;
		this.sacar(n);
		this.paso(camino.length ? 'recorrer.primero' : 'recorrer.raiz', { nodo: n, raiz: this.raiz }, { activo: [n, ...camino] });
		while (n.der) {
			n = this.avanzarDesde(n);
		}
		this.paso('recorrer.fin', { nodo: n, total: this.salida.length }, { visitado: this.yaSalidos(), activo: [`${n.id}.der`] });
		this.salida = null;
		this.actual = null;
	}

	/** Salta al siguiente en orden y lo saca. */
	avanzarDesde(n) {
		const enlace = `${n.id}.der`;
		const visitado = this.yaSalidos();
		this.contar('saltos');
		if (n.hilo) {
			this.sacar(n.der);
			this.paso('recorrer.hilo', { nodo: n, sig: n.der }, { visitado, activo: [n.der, enlace] });
			return n.der;
		}
		const { ultimo, camino } = this.bajarIzquierda(n.der);
		this.sacar(ultimo);
		const lejos = camino.length > 0;
		this.paso(lejos ? 'recorrer.hijo' : 'recorrer.hijoSolo', { nodo: n, hijo: n.der, sig: ultimo }, { visitado, activo: [ultimo, enlace, ...camino] }, elegirEntre(n.der, ultimo, 1));
		return ultimo;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		let [n, padre, lado] = [this.raiz, null, null];
		while (n && n.v !== valor) {
			[padre, lado] = [n, this.comparar(valor, n)];
			n = this.hijo(padre, lado);
		}
		if (!n) {
			this.paso('eliminar.noEsta', { valor, ultimo: padre }, { activo: [padre] });
			return;
		}
		this.contar('comparaciones');
		this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
		const derecho = this.hijo(n, 'der');
		if (n.izq && derecho) {
			this.quitarConDos(n, padre, lado);
		}
		else if (n.izq) {
			this.quitarConIzquierdo(n, padre, lado);
		}
		else if (derecho) {
			this.enganchar(padre, lado, derecho);
			this.paso('eliminar.subeDer', { nodo: { texto: n.v }, hijo: derecho }, { activo: [derecho] });
		}
		else {
			this.quitarHoja(n, padre, lado);
		}
	}

	quitarHoja(n, padre, lado) {
		const nodo = { texto: n.v };
		if (!padre) {
			this.raiz = null;
			this.paso('eliminar.unico', { nodo });
			return;
		}
		this.contar('enlaces');
		if (lado === 'izq') {
			padre.izq = null;
			this.paso('eliminar.hojaIzq', { nodo, padre }, { activo: [padre] });
			return;
		}
		// El hueco de la derecha no puede quedar vacío: recupera el hilo.
		padre.der = n.der;
		padre.hilo = true;
		this.paso(n.der ? 'eliminar.hojaDer' : 'eliminar.hojaDerFin', { nodo, padre, destino: n.der }, { activo: [padre, `${padre.id}.der`] }, n.der ? { respuesta: 0 } : {});
	}

	quitarConIzquierdo(n, padre, lado) {
		const previo = this.nodos(n.izq).at(-1);
		previo.der = n.der;
		this.contar('enlaces');
		this.paso(n.der ? 'eliminar.redirige' : 'eliminar.redirigeFin', { previo, nodo: n, destino: n.der }, { borrar: [n], activo: [previo, `${previo.id}.der`] });
		this.enganchar(padre, lado, n.izq);
		this.paso('eliminar.subeIzq', { nodo: { texto: n.v }, hijo: n.izq }, { activo: [n.izq] });
	}

	/** Su sitio lo ocupa el siguiente en orden, que nunca tiene hijo izquierdo. */
	quitarConDos(n, padre, lado) {
		let [padreSig, sig] = [n, n.der];
		while (sig.izq) {
			[padreSig, sig] = [sig, sig.izq];
			this.contar('saltos');
		}
		const lejos = padreSig !== n;
		this.paso(lejos ? 'eliminar.dos' : 'eliminar.dosCerca', { nodo: n, sig, der: n.der }, { borrar: [n], activo: [sig] }, elegirEntre(n.der, sig, 0));

		const previo = this.nodos(n.izq).at(-1);
		previo.der = sig;
		this.contar('enlaces');
		this.paso('eliminar.redirigeDos', { previo, nodo: n, sig }, { borrar: [n], activo: [sig, `${previo.id}.der`] });

		if (lejos) {
			const hijo = this.hijo(sig, 'der');
			this.enganchar(padreSig, 'izq', hijo);
			this.suelto = { nodo: sig, padre: padreSig, lado: 'izq', seVa: true };
			this.paso(hijo ? 'eliminar.dejaHijo' : 'eliminar.deja', { sig, padre: padreSig, hijo }, { borrar: [n], activo: [sig] });
			sig.der = n.der;
			sig.hilo = false;
			this.contar('enlaces');
		}
		sig.izq = n.izq;
		this.contar('enlaces');
		this.enganchar(padre, lado, sig);
		this.paso(lejos ? 'eliminar.ocupa' : 'eliminar.ocupaCerca', { sig, nodo: { texto: n.v }, izq: sig.izq, der: sig.der }, { activo: [sig] });
	}

	// ---- Poner los hilos de una vez -------------------------------------------

	/** Quita todos los hilos y los vuelve a poner recorriendo el árbol en orden. */
	enhebrar() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const nodos = this.nodos();
		const libres = nodos.filter(n => n.hilo);
		libres.forEach(n => {
			n.der = null;
			n.hilo = false;
		});
		this.paso(nodos.length > 1 ? 'enhebrar.sin' : 'enhebrar.sinUno', { libres: libres.length, nodos: nodos.length });
		this.paso('enhebrar.primero', { nodo: nodos[0] }, { activo: [nodos[0]] });
		for (let i = 1; i < nodos.length; i++) {
			this.enhebrarPareja(nodos[i - 1], nodos[i]);
		}
		const ultimo = nodos.at(-1);
		ultimo.hilo = true;
		this.contar('enlaces');
		this.paso('enhebrar.fin', { ultimo }, { activo: [`${ultimo.id}.der`] });
	}

	enhebrarPareja(anterior, n) {
		const ocupado = Boolean(anterior.der);
		if (!ocupado) {
			anterior.der = n;
			anterior.hilo = true;
			this.contar('enlaces');
		}
		this.contar('visitas');
		this.paso(ocupado ? 'enhebrar.hijo' : 'enhebrar.hilo', { anterior, nodo: n }, { comparando: [anterior], activo: [n, ocupado ? null : `${anterior.id}.der`] }, { respuesta: ocupado ? 1 : 0 });
	}
}
