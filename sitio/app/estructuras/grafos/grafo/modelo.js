import { GrafoEditable } from '../../_comun/grafo.js';

export const MAX_VERTICES = 8;
export const MAX_ARISTAS = 12;

/** vertices: nombre → [x, y]. aristas: 'AB' va de A a B si el grafo es dirigido. */
export const EJEMPLOS = {
	seis: {
		titulo: 'Seis vértices',
		vertices: { A: [-150, 0], B: [-62, -88], C: [-62, 88], D: [62, -88], E: [62, 88], F: [150, 0] },
		aristas: ['AB', 'CE', 'AC', 'ED', 'CB', 'EF', 'BD']
	},
	triangulo: {
		titulo: 'Un triángulo',
		vertices: { A: [0, -80], B: [95, 70], C: [-95, 70] },
		aristas: ['AB', 'BC', 'CA']
	},
	estrella: {
		titulo: 'Una estrella',
		vertices: { A: [0, 0], B: [-75, -95], C: [75, -95], D: [150, 0], E: [75, 95], F: [-75, 95], G: [-150, 0] },
		aristas: ['AB', 'AC', 'AD', 'AE', 'AF', 'AG']
	},
	completo: {
		titulo: 'Todos con todos',
		vertices: { A: [0, -100], B: [115, -28], C: [72, 92], D: [-72, 92], E: [-115, -28] },
		aristas: ['AB', 'AC', 'AD', 'AE', 'BC', 'BD', 'BE', 'CD', 'CE', 'DE']
	},
	suelto: {
		titulo: 'Con un vértice suelto',
		vertices: { A: [-140, -70], B: [-20, -70], C: [-140, 70], D: [-20, 70], E: [120, 0] },
		aristas: ['AB', 'AC', 'BD', 'CD']
	},
	disperso: {
		titulo: 'Ocho vértices y pocas aristas',
		vertices: { A: [-150, -60], B: [-50, -95], C: [50, -95], D: [150, -60], E: [150, 60], F: [50, 95], G: [-50, 95], H: [-150, 60] },
		aristas: ['AB', 'BC', 'CD', 'DE', 'EF', 'FG', 'GH']
	},
	vacio: { titulo: 'Sin vértices', vertices: {}, aristas: [] }
};

/**
 * Un grafo guardado dos veces: el dibujo (vértices y aristas) y una representación
 * en memoria. Cada operación cambia primero el dibujo y después la representación,
 * para que se vea qué cuesta mantenerla al día.
 *
 * Cada variante dice cómo se representa y qué hace con ella: representar, lugares,
 * apuntar, borrar, hacerSitio, olvidar, vecinosDe, consultar y contarGrado.
 */
export class GrafoRepresentado extends GrafoEditable {
	crear({ ejemplo = 'seis', dirigido = false } = {}) {
		const { vertices, aristas } = EJEMPLOS[ejemplo];
		this.dirigido = dirigido;
		this.vertices = Object.entries(vertices).map(([id, [x, y]]) => ({ id, v: id, x, y }));
		this.aristas = aristas.map(par => {
			// Sin sentido, da igual el orden: se escribe en el alfabético.
			const [de, a] = dirigido ? par : [...par].sort();
			return { id: `${de}>${a}`, de, a };
		});
		this.representar();
	}

	// ---- Editar ---------------------------------------------------------------

	conectar({ de, a }) {
		const [v, w] = this.extremos(de, a);
		if (!v) {
			return;
		}
		const ya = this.aristaEntre(de, a);
		if (ya) {
			this.paso('yaUnidos', { arista: this.nombrar(ya) }, { activo: [v, w, ya, ...this.lugares(ya)] });
			return;
		}
		if (this.aristas.length >= MAX_ARISTAS) {
			this.paso('sinSitio', { maximo: MAX_ARISTAS });
			return;
		}
		const arista = { id: `${de}>${a}`, de, a };
		this.aristas.push(arista);
		this.paso('unir.dibujo', { arista: this.nombrar(arista), donde: this.donde }, { nuevo: [arista], activo: [v, w] });
		this.apuntar(arista);
	}

	desconectar({ de, a }) {
		const arista = this.aristaEntre(de, a);
		if (!arista) {
			this.paso('noUnidos', { arista: this.nombrar({ de, a }) });
			return;
		}
		const sobran = this.lugares(arista);
		this.aristas = this.aristas.filter(e => e !== arista);
		this.paso('separar.dibujo', { arista: this.nombrarSinEnlace(arista), donde: this.donde }, { borrar: sobran, activo: [this.vertice(de), this.vertice(a)] });
		this.borrar(arista);
	}

	agregarVertice() {
		if (this.vertices.length >= MAX_VERTICES) {
			this.paso('lleno', { maximo: MAX_VERTICES });
			return;
		}
		const id = this.letraNueva();
		const nuevo = { id, v: id, ...this.huecoLibre() };
		this.vertices.push(nuevo);
		this.paso('vertice.dibujo', { vertice: nuevo, donde: this.donde }, { nuevo: [nuevo] });
		this.hacerSitio(nuevo);
	}

	quitarVertice({ vertice }) {
		const v = this.vertice(vertice);
		if (!v) {
			this.paso('noEsta', { vertice });
			return;
		}
		const suyas = this.aristas.filter(e => e.de === vertice || e.a === vertice);
		this.paso(suyas.length ? 'quitar.marca' : 'quitar.suelto', { vertice: v, cuantas: suyas.length, aristas: suyas.map(e => this.nombrar(e).texto).sort() }, { borrar: [v, ...suyas] });
		this.aristas = this.aristas.filter(e => !suyas.includes(e));
		this.vertices = this.vertices.filter(x => x !== v);
		this.olvidar(vertice, suyas);
	}

	// ---- Preguntar ------------------------------------------------------------

	listar({ vertice }) {
		const v = this.vertice(vertice);
		if (!v) {
			this.paso('noEsta', { vertice });
			return;
		}
		this.vecinosDe(v);
	}

	preguntar({ de, a }) {
		const [v, w] = this.extremos(de, a);
		if (v) {
			this.consultar(v, w);
		}
	}

	grado({ vertice }) {
		const v = this.vertice(vertice);
		if (!v) {
			this.paso('noEsta', { vertice });
			return;
		}
		this.contarGrado(v);
	}

	// ---- Ayudas para las variantes --------------------------------------------

	/** Los dos vértices pedidos, o una lista vacía (y contado por qué) si no sirven. */
	extremos(de, a) {
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('noEsta', { vertice: v ? a : de });
			return [];
		}
		if (v === w) {
			this.paso('bucle', { vertice: v }, { activo: [v] });
			return [];
		}
		return [v, w];
	}

	/** Cómo se lee una arista en una frase. El id la enlaza con el dibujo. */
	nombrar({ id, de, a }) {
		return { texto: de + (this.dirigido ? '→' : '–') + a, id };
	}

	nombrarSinEnlace({ de, a }) {
		return this.nombrar({ de, a });
	}

	/**
	 * Lee una lista de principio a fin. Lo que no interesa se cuenta en un solo
	 * paso: leerlo cuesta igual, pero verlo de uno en uno no enseña nada.
	 * alMirar devuelve true para dejar de leer.
	 */
	leerPorTandas(lista, interesa, alSaltar, alMirar) {
		let tanda = [];
		const soltar = () => {
			if (tanda.length > 0) {
				this.contar('accesos', tanda.length);
				alSaltar(tanda);
				tanda = [];
			}
		};
		for (const cosa of lista) {
			if (!interesa(cosa)) {
				tanda.push(cosa);
				continue;
			}
			soltar();
			this.contar('accesos');
			if (alMirar(cosa)) {
				return;
			}
		}
		soltar();
	}

	/** Los vecinos ya encontrados, con las aristas que llevan a ellos. */
	marcasDe(v, hallados) {
		return hallados.flatMap(id => [this.vertice(id), this.aristaEntre(v.id, id)]);
	}

	/** Lista para una frase: una lista vacía también se tiene que poder leer. */
	oNinguno(ids) {
		return ids.length ? ids : 'ninguno';
	}

	/** «1 fila», «6 filas». */
	contadas(n, una, varias) {
		return `${n} ${n === 1 ? una : varias}`;
	}

	// ---- Vértices nuevos ------------------------------------------------------

	/** La letra siguiente a la última. Así el nuevo va siempre al final. */
	letraNueva() {
		const ultima = Math.max(64, ...this.vertices.map(v => v.id.charCodeAt(0)));
		if (ultima < 90) {
			return String.fromCharCode(ultima + 1);
		}
		return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(l => !this.vertice(l));
	}

	/** El sitio más despejado: lejos de los demás vértices y de las aristas. */
	huecoLibre() {
		let mejor = null;
		for (let x = -150; x <= 150; x += 50) {
			for (let y = -95; y <= 95; y += 47.5) {
				const aVertices = Math.min(110, ...this.vertices.map(v => Math.hypot(v.x - x, v.y - y)));
				const aAristas = Math.min(45, ...this.aristas.map(e => distanciaATrazo([x, y], this.vertice(e.de), this.vertice(e.a))));
				const valor = aVertices + 2 * aAristas - Math.hypot(x, y) / 50;
				if (!mejor || valor > mejor.valor) {
					mejor = { x, y, valor };
				}
			}
		}
		return { x: mejor.x, y: mejor.y };
	}
}

function distanciaATrazo([x, y], p, q) {
	const [dx, dy] = [q.x - p.x, q.y - p.y];
	const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)));
	return Math.hypot(x - p.x - t * dx, y - p.y - t * dy);
}
