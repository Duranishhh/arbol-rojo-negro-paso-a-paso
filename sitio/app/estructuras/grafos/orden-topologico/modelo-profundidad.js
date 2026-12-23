import { Tareas, ficha } from './modelo.js';

/**
 * En profundidad: a una tarea solo se le da puesto cuando ya lo tienen todas las que
 * van detrás de ella. Los puestos se dan del último al primero.
 */
export class EnProfundidad extends Tareas {
	limpiar() {
		super.limpiar();
		// Las que esperan a que se coloquen las de detrás. La última es la actual.
		this.aMedias = [];
	}

	ordenar({ origen }) {
		if (!this.vertice(origen)) {
			this.limpiar();
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.preparar();
		this.contarPaso('plan');
		const primera = this.vertice(origen);
		for (const v of [primera, ...this.vertices.filter(x => x !== primera)]) {
			if (!this.tienePuesto(v.id) && !this.empezar(v, v === primera ? 'empieza' : 'otra')) {
				return;
			}
		}
		this.ponerEnFila();
	}

	// ---- El recorrido ---------------------------------------------------------

	empezar(v, clave) {
		this.aMedias.push(v.id);
		this.contarPaso(clave, { v, faltan: this.pendientes().length });
		return this.completar(v);
	}

	/** Da puesto a todo lo que va detrás de una tarea y luego a ella. False si hay un ciclo. */
	completar(v) {
		const detras = this.vecinos(v.id);
		for (const [i, { vertice: w, arista }] of detras.entries()) {
			this.contar('aristas');
			if (this.aMedias.includes(w.id)) {
				this.toparConCiclo(v, w, arista);
				return false;
			}
			if (this.tienePuesto(w.id)) {
				this.contarPaso('yaTiene', { v, w }, { comparando: [w, ficha(w.id), arista] });
				continue;
			}
			this.aMedias.push(w.id);
			// Antes de la primera no hay duda; al volver de una, sí.
			this.contarPaso('baja', { v, w }, {}, { respuesta: i > 0 ? 1 : undefined });
			if (!this.completar(w)) {
				return false;
			}
		}
		this.colocar(v, detras.length);
		return true;
	}

	colocar(v, cuantasDetras) {
		const hueco = this.puestos.lastIndexOf(null);
		this.aMedias.pop();
		this.puestos[hueco] = v.id;
		const datos = { v, puesto: hueco + 1, cuantas: cuantasDetras };
		const marcas = { encontrado: [v, ficha(v.id)] };
		if (cuantasDetras === 0) {
			this.contarPaso('puesto.nadie', datos, marcas);
		}
		else {
			// Con una sola flecha la respuesta se repite: basta con preguntarlo la primera vez.
			const hayDuda = cuantasDetras > 1 || this.puestos.filter(Boolean).length === 2;
			this.contarPaso('puesto.listo', datos, marcas, { respuesta: hayDuda ? 0 : undefined });
		}
	}

	toparConCiclo(v, w, arista) {
		this.contarPaso('topa', { v, w }, { comparando: [w, ficha(w.id)], error: [arista] }, { respuesta: 1 });
		this.explicarCiclo(this.aMedias.slice(this.aMedias.indexOf(w.id)));
	}

	// ---- Lo que se señala -----------------------------------------------------

	/** La actual y el camino de flechas por el que se ha llegado a ella. */
	marcas() {
		const esperan = [...this.aMedias];
		const actual = esperan.pop();
		const camino = this.aMedias.slice(1).map((v, i) => this.aristaEntre(this.aMedias[i], v));
		return { frontera: esperan, activo: actual ? [actual, ficha(actual), ...camino] : [] };
	}

	describirEspera() {
		return `A medias: ${this.aMedias.join(', ') || 'ninguna'}.`;
	}
}
