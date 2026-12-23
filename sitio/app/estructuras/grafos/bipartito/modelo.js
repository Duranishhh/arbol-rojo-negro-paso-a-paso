import { GrafoEditable, EJEMPLOS } from '../../_comun/grafo.js';

export const COLORES = { a: { uno: 'azul', varios: 'azules' }, b: { uno: 'amarillo', varios: 'amarillos' } };

const contrario = color => (color === 'a' ? 'b' : 'a');

/** Los mismos enlaces, dibujados para que el reparto en dos grupos no salte a la vista. */
export const GRAFOS = {
	hexagono: {
		titulo: 'Hexágono',
		vertices: { A: [-75, -105], B: [75, -105], C: [150, 0], D: [75, 105], E: [-75, 105], F: [-150, 0] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['A', 'F']]
	},
	pentagono: {
		titulo: 'Pentágono',
		vertices: EJEMPLOS.completo.vertices,
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['A', 'E']]
	},
	partes: EJEMPLOS.dosPartes,
	rejilla: {
		titulo: 'Rejilla de tres por tres',
		vertices: { A: [-110, -90], B: [0, -90], C: [110, -90], D: [-110, 0], E: [0, 0], F: [110, 0], G: [-110, 90], H: [0, 90], I: [110, 90] },
		aristas: [['A', 'B'], ['B', 'C'], ['D', 'E'], ['E', 'F'], ['G', 'H'], ['H', 'I'], ['A', 'D'], ['B', 'E'], ['C', 'F'], ['D', 'G'], ['E', 'H'], ['F', 'I']]
	},
	arbol: EJEMPLOS.arbol,
	tresConTres: {
		titulo: 'Tres con tres',
		vertices: { A: [-170, -90], B: [-50, -90], C: [150, -90], D: [-170, 90], E: [-50, 90], F: [150, 90] },
		aristas: [['A', 'B'], ['A', 'D'], ['A', 'F'], ['B', 'C'], ['C', 'D'], ['C', 'F'], ['B', 'E'], ['D', 'E'], ['E', 'F']]
	}
};

/** Pinta el grafo con dos colores, en anchura, o enseña el ciclo impar que lo impide. */
export class Bipartito extends GrafoEditable {
	static ejemplos = GRAFOS;

	limpiar() {
		this.cola = [];
		this.color = {};
		// De quién recibió el color cada vértice, y por qué arista: { v, arista }.
		this.padre = {};
		this.comprobadas = [];
		// Los dos caminos que retroceden desde la arista que falla.
		this.camino = { vertices: [], aristas: [] };
		this.ciclo = [];
		this.choque = null;
		// Cierto cuando los colores ya se han separado en dos columnas.
		this.columnas = false;
	}

	comprobar({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.pintar(inicio, 'a');
		this.paso('inicio', { origen: inicio }, { ...this.marcas(), nuevo: [inicio, this.cola[0]] });
		while (this.recorrerParte()) {
			const faltan = this.vertices.filter(v => !this.color[v.id]);
			if (faltan.length === 0) {
				this.repartir();
				return;
			}
			this.pintar(faltan[0], 'a');
			this.paso('otra.parte', { faltan, n: faltan.length, nuevo: faltan[0] }, { ...this.marcas(), nuevo: [faltan[0], this.cola[0]] }, { respuesta: 2 });
		}
	}

	/** Vacía la cola. Devuelve falso si alguna arista une dos vértices del mismo color. */
	recorrerParte() {
		while (this.cola.length > 0) {
			const actual = this.vertice(this.cola.shift().v);
			this.contar('visitas');
			const vecinos = this.vecinos(actual.id);
			const pendientes = vecinos.filter(({ arista }) => !this.comprobadas.includes(arista.id));
			const clave = pendientes.length ? 'sale' : vecinos.length ? 'sale.nada' : 'sale.solo';
			this.paso(clave, { actual, ...this.nombres(actual), n: pendientes.length }, { ...this.marcas(), activo: [actual] });
			for (const pendiente of pendientes) {
				if (!this.revisar(actual, pendiente)) {
					return false;
				}
			}
		}
		return true;
	}

	/** Mira una arista. Devuelve falso si hace imposible el reparto. */
	revisar(actual, { vertice: vecino, arista }) {
		this.contar('aristas');
		this.comprobadas.push(arista.id);
		if (vecino === actual) {
			this.fallarPorBucle(actual, arista);
			return false;
		}
		const datos = { actual, vecino, ...this.nombres(actual) };
		if (!this.color[vecino.id]) {
			this.pintar(vecino, contrario(this.color[actual.id]), { v: actual.id, arista: arista.id });
			this.paso('vecino.nuevo', datos, { ...this.marcas(), activo: [actual], nuevo: [vecino, this.cola.at(-1), arista] }, { respuesta: 0 });
			return true;
		}
		if (this.color[vecino.id] !== this.color[actual.id]) {
			this.paso('vecino.bien', datos, { ...this.marcas(), activo: [actual], encontrado: [vecino, arista] }, { respuesta: 1 });
			return true;
		}
		this.choque = arista.id;
		this.paso('vecino.choca', datos, { ...this.marcas(), error: [actual, vecino, arista] }, { respuesta: 2 });
		this.buscarCiclo(actual, vecino);
		return false;
	}

	pintar(v, color, padre = null) {
		this.color[v.id] = color;
		this.padre[v.id] = padre;
		this.contar('colores');
		this.cola.push(this.dato(v.id));
	}

	/**
	 * Retrocede a la vez desde los dos extremos. En anchura, dos vecinos del mismo
	 * color están siempre a igual distancia del inicio: los caminos se juntan a la par.
	 */
	buscarCiclo(uno, otro) {
		const ramas = [[uno], [otro]];
		this.camino.vertices = [uno.id, otro.id];
		while (ramas[0].at(-1) !== ramas[1].at(-1)) {
			const [a, b] = ramas.map(r => r.at(-1));
			const [desdeA, desdeB] = [a, b].map(v => this.vertice(this.padre[v.id].v));
			ramas[0].push(desdeA);
			ramas[1].push(desdeB);
			this.camino.vertices = [...new Set(ramas.flat().map(v => v.id))];
			this.camino.aristas.push(this.padre[a.id].arista, this.padre[b.id].arista);
			const clave = desdeA === desdeB ? 'ciclo.junta' : ramas[0].length === 2 ? 'ciclo.sube' : 'ciclo.sigue';
			this.paso(clave, { a, b, desdeA, desdeB }, this.marcas());
		}
		this.cola = [];
		this.ciclo = [...ramas[0], ...ramas[1].slice(0, -1).reverse()].map(v => v.id);
		this.paso('ciclo.impar', { n: this.ciclo.length, a: uno, b: otro }, this.marcas());
		this.paso('fin.no', {}, this.marcas());
	}

	fallarPorBucle(v, arista) {
		this.choque = arista.id;
		this.ciclo = [v.id];
		this.cola = [];
		this.paso('vecino.bucle', { actual: v }, { ...this.marcas(), error: [v, arista] });
		this.paso('fin.bucle', {}, { ...this.marcas(), error: [v, arista] });
	}

	/** Todo ha salido bien: cada color, a su columna. */
	repartir() {
		this.paso('fin.si', {}, this.marcas(), { respuesta: 0 });
		this.columnas = true;
		this.paso(this.aristas.length ? 'columnas' : 'columnas.sueltos', { n: this.aristas.length }, this.marcas());
	}

	nombres(v) {
		const color = this.color[v.id];
		return { color: COLORES[color].uno, contrario: COLORES[contrario(color)].uno, contrarios: COLORES[contrario(color)].varios };
	}

	deColor(color) {
		return this.vertices.filter(v => this.color[v.id] === color);
	}

	/** Lo que se ve en todos los pasos: la cola, las aristas ya miradas y, si falla, el porqué. */
	marcas() {
		return {
			visitado: this.comprobadas,
			frontera: this.camino.vertices.length ? [] : this.cola.map(f => f.v),
			solucion: [...this.camino.vertices, ...this.camino.aristas],
			error: this.choque ? [this.choque] : []
		};
	}

	// ---- Bucles -----------------------------------------------------------------

	/** Aquí un vértice sí puede unirse consigo mismo: es el ciclo impar más corto. */
	conectar({ de, a }) {
		const v = this.vertice(de);
		if (de !== a || !v) {
			super.conectar({ de, a });
			return;
		}
		this.limpiar();
		const ya = this.aristaEntre(de, de);
		if (ya) {
			this.paso('bucle.ya', { vertice: v }, { activo: [v, ya] });
			return;
		}
		const bucle = { id: `${de}>${de}`, de, a: de };
		this.aristas.push(bucle);
		this.paso('grafo.bucle', { vertice: v }, { nuevo: [bucle], activo: [v] });
	}

	desconectar({ de, a }) {
		const v = this.vertice(de);
		if (de !== a || !v) {
			super.desconectar({ de, a });
			return;
		}
		this.limpiar();
		const bucle = this.aristaEntre(de, de);
		if (!bucle) {
			this.paso('bucle.noHay', { vertice: v }, { activo: [v] });
			return;
		}
		this.paso('bucle.cortar', { vertice: v }, { borrar: [bucle] });
		this.aristas = this.aristas.filter(e => e !== bucle);
		this.paso('grafo.cortada', { aristas: this.aristas.length });
	}

	describir() {
		const partes = ['a', 'b'].filter(c => this.deColor(c).length).map(c => ` En ${COLORES[c].uno}: ${this.deColor(c).map(v => v.id).join(', ')}.`);
		const resultado = this.columnas ? ' Es bipartito.' : this.ciclo.length ? ` No es bipartito: ciclo ${this.ciclo.join(', ')}.` : '';
		return super.describir() + partes.join('') + resultado;
	}
}
