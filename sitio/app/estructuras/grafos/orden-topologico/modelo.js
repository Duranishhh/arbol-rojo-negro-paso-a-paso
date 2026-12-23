import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';

/** Lo que comparten las dos formas de ordenar: los puestos, el ciclo y la fila final. */
export class Tareas extends GrafoEditable {
	static ejemplos = GRAFOS;

	crear({ ejemplo } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	/** Todo lo que sigue guarda nombres de tareas o identificadores de flechas. */
	limpiar() {
		// Un hueco por tarea. Está vacío, o tiene a la que le ha tocado ese puesto.
		this.puestos = [];
		// Mientras se busca el orden se ven las listas; al final, las tareas en fila.
		this.enMarcha = false;
		this.enFila = false;
	}

	/** Prepara los huecos. Devuelve false si no hay nada que ordenar. */
	preparar() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return false;
		}
		this.enMarcha = true;
		this.puestos = this.vertices.map(() => null);
		return true;
	}

	// ---- El final -------------------------------------------------------------

	ponerEnFila() {
		if (this.vertices.length === 1) {
			this.contarPaso('fin.una');
			return;
		}
		this.enFila = true;
		this.paso('fila');
		const libre = this.vecinosSinFlecha();
		if (libre) {
			this.paso('fin.varios', { a: libre[0], b: libre[1] }, { comparando: libre });
		}
		else {
			this.paso('fin.unico');
		}
	}

	/** Dos seguidas en la fila sin flecha entre ellas, o null. Se podrían cambiar de sitio. */
	vecinosSinFlecha() {
		const i = this.puestos.findIndex((v, k) => k > 0 && !this.aristaEntre(this.puestos[k - 1], v));
		return i < 0 ? null : [this.vertice(this.puestos[i - 1]), this.vertice(this.puestos[i])];
	}

	/** El ciclo es una lista de nombres: de cada uno sale una flecha al siguiente. */
	explicarCiclo(ciclo) {
		const flechas = ciclo.map((v, i) => this.aristaEntre(v, ciclo[(i + 1) % ciclo.length]));
		this.contarPaso('ciclo', { ciclo: [...ciclo, ciclo[0]].join(' → '), v: this.vertice(ciclo[0]) }, { error: [...ciclo, ...flechas] });
	}

	// ---- Consultas ------------------------------------------------------------

	tienePuesto(id) {
		return this.puestos.includes(id);
	}

	/** Las que todavía no tienen puesto. */
	pendientes() {
		return this.vertices.filter(v => !this.tienePuesto(v.id));
	}

	/** De quién salen las flechas que llegan a una tarea. */
	esperaA(id) {
		return this.vertices.filter(v => this.aristas.some(e => e.de === v.id && e.a === id));
	}

	/** Un paso con lo que se señala siempre, más las marcas propias del momento. */
	contarPaso(clave, datos = {}, marcas = {}, extra = {}) {
		this.paso(clave, datos, { visitado: this.puestos.filter(Boolean), ...this.marcas(), ...marcas }, extra);
	}

	describir() {
		if (this.vertices.length === 0) {
			return 'No hay tareas.';
		}
		if (!this.enMarcha) {
			const flechas = this.aristas.map(e => `${e.de} antes que ${e.a}`);
			return `Tareas: ${this.vertices.map(v => v.id).join(', ')}. Flechas: ${flechas.join('; ') || 'ninguna'}.`;
		}
		const puestas = this.puestos.map((v, i) => (v ? `${i + 1}, ${v}` : null)).filter(Boolean);
		return `Puestos dados: ${puestas.join('; ') || 'ninguno'}. ${this.describirEspera()}`;
	}
}

/** La ficha de una tarea: pasa de la lista a su puesto en el orden. */
export const ficha = id => `ficha.${id}`;
