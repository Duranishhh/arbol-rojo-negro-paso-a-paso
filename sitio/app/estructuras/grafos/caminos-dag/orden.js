import { GrafoEditable } from '../../_comun/grafo.js';

/** Un grafo dirigido que se puede poner en orden si no tiene ciclos. */
export class GrafoEnOrden extends GrafoEditable {
	crear({ ejemplo = Object.keys(this.constructor.ejemplos)[0] } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	salientes(id) {
		return this.vecinos(id);
	}

	/** Vértices de los que sale una flecha hacia este. */
	previos(id) {
		return this.vertices.filter(v => this.aristas.some(e => e.de === v.id && e.a === id));
	}

	/** Cuántas flechas le llegan de vértices que aún no están colocados. */
	porColocar(id) {
		return this.previos(id).filter(v => !this.orden.includes(v.id)).length;
	}

	/** El siguiente que ya no espera a nadie, o undefined si no queda ninguno. */
	siguienteLibre() {
		return this.vertices.find(v => !this.orden.includes(v.id) && this.porColocar(v.id) === 0);
	}

	/**
	 * Un ciclo entre los que se han quedado sin sitio. A todos les llega una flecha
	 * de otro de ellos, así que yendo hacia atrás se acaba repitiendo uno.
	 */
	buscarCiclo() {
		const atascado = v => !this.orden.includes(v.id);
		const vistos = [];
		let actual = this.vertices.find(atascado);
		while (!vistos.includes(actual)) {
			vistos.unshift(actual);
			actual = this.previos(actual.id).find(atascado);
		}
		const ciclo = vistos.slice(0, vistos.indexOf(actual) + 1);
		const primero = ciclo.indexOf(this.vertices.find(v => ciclo.includes(v)));
		return [...ciclo.slice(primero), ...ciclo.slice(0, primero)];
	}

	flechasDe(ciclo) {
		return ciclo.map((v, i) => this.aristaEntre(v.id, ciclo[(i + 1) % ciclo.length].id));
	}
}

/** Con el primero repetido al final, para que se vea que se cierra. */
export const escribirCiclo = ciclo => [...ciclo, ciclo[0]].map(v => v.v).join(' → ');
