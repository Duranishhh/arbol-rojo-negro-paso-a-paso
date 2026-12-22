import { GrafoEditable } from '../../_comun/grafo.js';

/** Recorrido en anchura: una cola decide a quién le toca. */
export class Anchura extends GrafoEditable {
	limpiar() {
		this.cola = [];
		this.orden = [];
		this.distancia = {};
		// Aristas por las que se descubrió cada vértice.
		this.arbol = [];
	}

	recorrer({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.descubrir(inicio, 0);
		this.paso('inicio', { origen: inicio }, { ...this.marcas(), frontera: [inicio] });

		while (this.cola.length > 0) {
			const ficha = this.cola.shift();
			const actual = this.vertice(ficha.v);
			this.orden.push(ficha);
			this.contar('visitas');
			this.paso('sale', { actual, distancia: this.distancia[actual.id] }, { ...this.marcas(), activo: [actual, ficha] });
			for (const { vertice: vecino, arista } of this.vecinos(actual.id)) {
				this.contar('aristas');
				const nuevo = !(vecino.id in this.distancia);
				if (nuevo) {
					this.descubrir(vecino, this.distancia[actual.id] + 1);
					this.arbol.push(arista.id);
				}
				this.paso(nuevo ? 'vecino.nuevo' : 'vecino.visto', { actual, vecino, distancia: this.distancia[vecino.id] },
					{ ...this.marcas(), activo: [actual], ...(nuevo ? { nuevo: [vecino, this.cola.at(-1), arista] } : { descartado: [arista] }) }, { respuesta: nuevo ? 0 : 1 });
			}
		}
		const faltan = this.vertices.filter(v => !(v.id in this.distancia));
		this.paso(faltan.length ? 'fin.faltan' : 'fin.todos', { origen: inicio, cuantos: this.orden.length, faltan: faltan.map(v => v.id) }, { ...this.marcas(), descartado: faltan });
	}

	descubrir(v, distancia) {
		this.distancia[v.id] = distancia;
		this.cola.push(this.dato(v.id));
	}

	/** Lo que se ve en todos los pasos: visitados, en espera y el árbol. */
	marcas() {
		return { visitado: this.orden.map(f => f.v), frontera: this.cola.map(f => f.v), solucion: this.arbol };
	}
}
