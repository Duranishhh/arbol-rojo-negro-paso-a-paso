import { ArbolConHilos, elegirEntre } from './modelo.js';

const EMPEZAMOS = 'Empezamos en';
const BAJAMOS = 'Bajamos por la izquierda a';
const PASAMOS = 'Pasamos a la derecha, a';

/**
 * Recorrido de Morris: el árbol no tiene hilos, pero mientras se recorre se pone
 * uno cada vez que se baja por la izquierda, y se quita al volver.
 *
 * El método no necesita marcar los hilos: los reconoce porque acaban en el nodo
 * del que se viene. La marca «hilo» solo sirve aquí para dibujarlos distintos.
 */
export class Morris extends ArbolConHilos {
	crear() {
		super.crear();
		// Cuántos hilos ha llegado a haber a la vez en el último recorrido.
		this.maximo = 0;
	}

	insertar({ valor }) {
		if (!this.cabeOtro()) {
			return;
		}
		const nuevo = { id: this.id(), v: valor, izq: null, der: null, hilo: false };
		if (!this.raiz) {
			this.raiz = nuevo;
			this.paso('morris.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		const { padre, lado } = this.buscarHueco(valor);
		padre[lado] = nuevo;
		this.contar('enlaces');
		this.paso('morris.cuelga', { valor: nuevo, padre, lado: lado === 'izq' ? 'izquierda' : 'derecha' }, { nuevo: [nuevo] });
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		this.maximo = 0;
		let [n, llegada] = [this.raiz, EMPEZAMOS];
		while (n) {
			if (n.izq) {
				this.prepararVuelta(n, llegada);
				this.contar('saltos');
				[n, llegada] = [n.izq, BAJAMOS];
				continue;
			}
			this.sacar(n);
			this.paso('morris.sale', { nodo: n, llegada }, this.marcas(n));
			// Por la derecha se sigue: si es un hilo, devuelve a un nodo ya preparado.
			n = this.volverPorHilos(n);
			llegada = PASAMOS;
		}
		this.paso('morris.fin', { nodo: this.nodos().at(-1), maximo: this.maximo }, { visitado: this.yaSalidos() });
		this.salida = null;
		this.actual = null;
	}

	/** Deja un hilo desde el último de la izquierda de n hasta n. */
	prepararVuelta(n, llegada) {
		const { previo, camino } = this.ultimoDeSuIzquierda(n);
		const lejos = previo !== n.izq;
		this.paso(lejos ? 'morris.busca' : 'morris.buscaCerca', { nodo: n, llegada, izq: n.izq, previo }, { ...this.marcas(n), comparando: [previo, ...camino] }, elegirEntre(n.izq, previo, 1));
		previo.der = n;
		previo.hilo = true;
		this.maximo = Math.max(this.maximo, this.nodos().filter(x => x.hilo).length);
		this.contar('enlaces');
		this.paso('morris.pone', { nodo: n, previo }, this.marcas(n, `${previo.id}.der`));
	}

	/** Mientras el enlace derecho sea un hilo, vuelve por él. Devuelve por quién seguir. */
	volverPorHilos(n) {
		while (n.hilo) {
			const vuelta = n.der;
			this.contar('saltos');
			this.paso('morris.vuelve', { anterior: n, nodo: vuelta }, this.marcas(vuelta, `${n.id}.der`));
			this.quitarHilo(vuelta);
			this.sacar(vuelta);
			this.paso('morris.saleTrasVolver', { nodo: vuelta }, this.marcas(vuelta));
			n = vuelta;
		}
		if (n.der) {
			this.contar('saltos');
		}
		return n.der;
	}

	quitarHilo(n) {
		const { previo, camino } = this.ultimoDeSuIzquierda(n);
		previo.der = null;
		previo.hilo = false;
		this.contar('enlaces');
		this.paso('morris.quita', { nodo: n, previo }, { ...this.marcas(n), comparando: [previo, ...camino] }, { respuesta: 1 });
	}

	/** Un paso a la izquierda y después siempre a la derecha, sin tomar el hilo de vuelta. */
	ultimoDeSuIzquierda(n) {
		const camino = [`${n.id}.izq`];
		let previo = n.izq;
		this.contar('saltos');
		while (previo.der && previo.der !== n) {
			camino.push(`${previo.id}.der`);
			previo = previo.der;
			this.contar('saltos');
		}
		return { previo, camino };
	}

	marcas(n, enlace) {
		return { visitado: this.yaSalidos(), activo: [n, enlace] };
	}
}
