import { mostrar } from '../../../nucleo/textos.js';
import { EJEMPLOS, GrafoEditable } from '../../_comun/grafo.js';

/** Grafos pensados para este algoritmo. Se suman a los comunes. */
export const GRAFOS = {
	...EJEMPLOS,
	// Con A a la izquierda, ninguna flecha queda debajo de una distancia.
	completo: { ...EJEMPLOS.completo, vertices: { A: [-125, -36], B: [0, -115], C: [125, -36], D: [78, 95], E: [-78, 95] } },
	desvio: {
		titulo: 'Directo o dando un rodeo',
		vertices: { A: [-190, 0], B: [-75, -95], C: [75, -95], D: [0, 95], E: [190, 0] },
		aristas: [['A', 'B', 3], ['B', 'C', 2], ['C', 'E', 2], ['A', 'D', 4], ['D', 'E', 5], ['A', 'E', 10]]
	},
	rombo: {
		titulo: 'Dos caminos iguales',
		vertices: { A: [-170, 0], B: [-40, -80], C: [-40, 80], D: [90, 0], E: [210, 0] },
		aristas: [['A', 'B', 2], ['A', 'C', 2], ['B', 'D', 3], ['C', 'D', 3], ['D', 'E', 1]]
	},
	engano: {
		titulo: 'Un peso negativo que engaña',
		vertices: { A: [-160, 0], B: [0, -85], C: [0, 85], D: [160, -85] },
		aristas: [['A', 'B', 2], ['A', 'C', 5], ['C', 'B', -4], ['B', 'D', 3]]
	},
	inofensivo: {
		titulo: 'Un peso negativo sin consecuencias',
		vertices: { A: [-160, 0], B: [0, -85], C: [0, 85], D: [160, 0] },
		aristas: [['A', 'B', 2], ['A', 'C', 4], ['B', 'D', 6], ['C', 'D', -1]]
	},
	vuelta: {
		titulo: 'Una vuelta que resta',
		vertices: { A: [-210, -80], B: [-80, -80], C: [60, -80], D: [-10, 90], E: [190, -80] },
		aristas: [['A', 'B', 1], ['B', 'C', 2], ['C', 'D', -5], ['D', 'B', 1], ['C', 'E', 3]]
	}
};

const escribirCamino = vertices => vertices.join(' → ');

/** Dijkstra con una cola de prioridad: siempre sale el que está más cerca del origen. */
export class Dijkstra extends GrafoEditable {
	crear({ ejemplo = 'barrio', dirigido = false } = {}) {
		const { vertices, aristas } = GRAFOS[ejemplo];
		this.dirigido = dirigido;
		this.vertices = Object.entries(vertices).map(([id, [x, y]]) => ({ id, v: id, x, y }));
		this.aristas = aristas.map(([de, a, peso]) => ({ id: `${de}>${a}`, de, a, peso }));
		this.limpiar();
	}

	limpiar() {
		this.origen = null;
		this.destino = null;
		// La tabla: por cada vértice, su mejor distancia conocida y de quién se viene.
		this.distancia = {};
		this.previo = {};
		// Fichas en espera, { id, v, d }, con la más cercana primero.
		this.cola = [];
		this.definitivos = [];
		// El vértice que acaba de salir, mientras se miran sus aristas.
		this.actual = null;
		// Lo que costaría llegar a un vecino por el actual, antes de decidir.
		this.propuestas = {};
		this.camino = [];
		// La tabla solo sirve para leer caminos si el recorrido llegó al final.
		this.completo = false;
	}

	// ---- Operaciones ----------------------------------------------------------

	recorrer({ origen }) {
		if (!this.empezar(origen)) {
			return;
		}
		while (this.cola.length > 0) {
			const actual = this.sacar();
			if (actual) {
				this.explorar(actual);
			}
		}
		this.terminar();
	}

	/** Como recorrer, pero se detiene en cuanto sale el destino. */
	irA({ origen, destino }) {
		if (!this.empezar(origen, destino)) {
			return;
		}
		while (this.cola.length > 0) {
			const actual = this.sacar();
			if (actual?.id === destino) {
				this.contarPaso('llega', { destino: actual, distancia: this.distancia[destino].v }, { encontrado: [actual, `dist.${destino}`] });
				this.leerHaciaAtras(actual);
				return;
			}
			if (actual) {
				this.explorar(actual);
			}
		}
		const meta = this.vertice(destino);
		this.contarPaso('sinCamino', { origen: this.vertice(origen), destino: meta }, { descartado: [meta] });
	}

	/** Lee un camino en la tabla que dejó recorrer, sin volver a calcular nada. */
	leerCamino({ destino }) {
		this.camino = [];
		const meta = this.vertice(destino);
		if (!meta) {
			this.paso('grafo.noEsta', { vertice: destino });
			return;
		}
		if (!this.completo) {
			this.limpiar();
			this.paso('leer.sinTabla', { destino: meta });
			return;
		}
		if (!(destino in this.distancia)) {
			this.contarPaso('leer.infinita', { origen: this.vertice(this.origen), destino: meta }, { activo: [`dist.${destino}`], descartado: [meta] });
			return;
		}
		this.leerHaciaAtras(meta);
	}

	/** Volver a unir dos vértices ya unidos sirve para cambiar el peso. */
	conectar({ de, a, peso = 1 }) {
		const arista = this.aristaEntre(de, a);
		if (!arista) {
			super.conectar({ de, a, peso });
			return;
		}
		this.limpiar();
		const antes = arista.peso;
		arista.peso = peso;
		this.paso(antes === peso ? 'peso.igual' : 'peso.cambia', { de: this.vertice(de), a: this.vertice(a), antes, peso }, { activo: [arista] });
	}

	// ---- Las partes del algoritmo ---------------------------------------------

	empezar(origen, destino = null) {
		this.limpiar();
		for (const id of [origen, destino]) {
			if (id !== null && !this.vertice(id)) {
				this.paso('grafo.noEsta', { vertice: id });
				return false;
			}
		}
		this.origen = origen;
		this.destino = destino;
		this.distancia[origen] = this.dato(0);
		const ficha = this.encolar(origen, 0);
		this.contarPaso('inicio', { origen: this.vertice(origen) }, { nuevo: [ficha, this.distancia[origen]] });
		return true;
	}

	/** Pone en la cola a un vértice o, si ya esperaba, lo adelanta. */
	encolar(v, d) {
		const i = this.cola.findIndex(f => f.v === v);
		const ficha = i < 0 ? { id: this.id('f'), v } : this.cola.splice(i, 1)[0];
		ficha.d = d;
		return this.colocar(ficha);
	}

	/** Inserta una ficha en su sitio. En los empates, detrás de las que ya estaban. */
	colocar(ficha) {
		const i = this.cola.findIndex(f => f.d > ficha.d);
		this.cola.splice(i < 0 ? this.cola.length : i, 0, ficha);
		return ficha;
	}

	/** Saca al más cercano, que pasa a ser definitivo. */
	sacar() {
		const pregunta = this.preguntaQuienSale();
		const ficha = this.cola.shift();
		const actual = this.vertice(ficha.v);
		this.actual = actual.id;
		this.definitivos.push(actual.id);
		this.contar('visitas');
		const iguales = this.empatadosCon(ficha);
		this.contarPaso(this.claveDeSalida(iguales), { actual, distancia: ficha.d, iguales, ...pregunta.datos }, { activo: [actual, `fila.${actual.id}`] }, pregunta.extra);
		return actual;
	}

	empatadosCon(ficha) {
		return this.cola.filter(f => f.d === ficha.d && !this.definitivos.includes(f.v)).map(f => this.vertice(f.v));
	}

	claveDeSalida(iguales) {
		if (this.definitivos.length === 1) {
			return 'sale.origen';
		}
		if (this.cola.length === 0) {
			return 'sale.ultimo';
		}
		return iguales.length > 0 ? 'sale.empate' : 'sale';
	}

	/** Solo se pregunta si hay entre quién elegir y no hay empate en cabeza. */
	preguntaQuienSale() {
		const enEspera = [...new Set(this.cola.map(f => f.v))].filter(v => !this.definitivos.includes(v));
		if (enEspera.length < 2 || this.cola[0].d === this.cola[1].d) {
			return {};
		}
		return this.elegirEntre(enEspera.slice(0, 4), this.cola[0].v);
	}

	/** Una pregunta cuyas opciones son vértices, en orden alfabético. */
	elegirEntre(vertices, correcto) {
		const opciones = [...vertices].sort();
		return {
			datos: Object.fromEntries(opciones.map((v, i) => [`opcion${i}`, this.vertice(v)])),
			extra: { respuesta: { correcta: opciones.indexOf(correcto), opciones: opciones.map((_, i) => `{opcion${i}}`) } }
		};
	}

	explorar(actual) {
		const vecinos = this.vecinos(actual.id);
		const cerrado = n => this.definitivos.includes(n.vertice.id);
		if (vecinos.length === 0) {
			this.contarPaso('sinVecinos', { actual }, { activo: [actual] });
		}
		this.saltarDefinitivos(actual, vecinos.filter(cerrado));
		vecinos.filter(n => !cerrado(n)).forEach(n => this.mirarVecino(actual, n));
		this.actual = null;
		this.propuestas = {};
	}

	/** Si el único es aquel del que venimos, no hace falta ni contarlo. */
	saltarDefinitivos(actual, vecinos) {
		this.contar('aristas', vecinos.length);
		const deSobra = vecinos.map(n => n.arista).filter(e => !this.esDelArbol(e));
		if (deSobra.length > 0) {
			this.contarPaso(this.claveSaltar, { actual, vecinos: vecinos.map(n => n.vertice) }, { activo: [actual], descartado: deSobra });
		}
	}

	mirarVecino(actual, { vertice: vecino, arista }) {
		this.contar('aristas');
		const antes = this.distancia[vecino.id]?.v;
		const propuesta = this.proponer(actual, vecino, arista);
		const datos = { actual, vecino, cuenta: propuesta.cuenta, total: propuesta.v, antes };
		if (antes === undefined) {
			const ficha = this.apuntar(vecino, actual, propuesta);
			this.contarPaso('descubrir', datos, { activo: [actual], nuevo: [vecino, arista, ficha, propuesta] });
			this.avisarSiEsDestino(vecino);
			return;
		}
		this.contarPaso('comparar', datos, { activo: [actual], comparando: [vecino, arista, propuesta, `dist.${vecino.id}`] });
		if (propuesta.v < antes) {
			const ficha = this.apuntar(vecino, actual, propuesta);
			this.contar('mejoras');
			this.contarPaso(this.claveMejora, datos, { activo: [actual], nuevo: [vecino, arista, ficha, propuesta] }, { respuesta: 0 });
			return;
		}
		this.contarPaso(propuesta.v === antes ? 'empate' : 'peor', { ...datos, previo: this.vertice(this.previo[vecino.id]) }, { activo: [actual], descartado: [arista, propuesta] }, { respuesta: 1 });
	}

	get claveMejora() { return 'mejora'; }

	get claveSaltar() { return 'saltar'; }

	/** La cuenta de siempre: lo que ya cuesta llegar al actual más el peso de la arista. */
	proponer(actual, vecino, arista) {
		const base = this.distancia[actual.id].v;
		const total = base + arista.peso;
		const signo = arista.peso < 0 ? '−' : '+';
		const propuesta = { ...this.dato(total), cuenta: `${mostrar(base)} ${signo} ${Math.abs(arista.peso)} = ${mostrar(total)}` };
		this.propuestas = { [vecino.id]: propuesta };
		return propuesta;
	}

	/** Acepta la propuesta: cambia la tabla y la cola. Devuelve la ficha. */
	apuntar(vecino, actual, propuesta) {
		this.propuestas = {};
		this.distancia[vecino.id] = propuesta;
		this.previo[vecino.id] = actual.id;
		return this.encolar(vecino.id, propuesta.v);
	}

	/** Descubrir el destino no es haber terminado: es la confusión más frecuente. */
	avisarSiEsDestino(vecino) {
		if (vecino.id === this.destino) {
			this.contarPaso('aunNo', { destino: vecino, distancia: this.distancia[vecino.id].v }, { activo: [vecino, `dist.${vecino.id}`] }, { respuesta: 1 });
		}
	}

	terminar() {
		this.completo = true;
		const origen = this.vertice(this.origen);
		const faltan = this.vertices.filter(v => !(v.id in this.distancia));
		if (this.vertices.length === 1) {
			this.contarPaso('fin.solo', { origen });
		}
		else if (faltan.length > 0) {
			this.contarPaso('fin.faltan', { origen, faltan }, { descartado: faltan });
		}
		else {
			this.contarPaso('fin.todos', { origen });
		}
	}

	// ---- El camino ------------------------------------------------------------

	leerHaciaAtras(destino) {
		const origen = this.vertice(this.origen);
		this.camino = [destino.id];
		if (destino === origen) {
			this.contarPaso('camino.mismo', { origen });
			return;
		}
		this.contarPaso('camino.empieza', { origen, destino }, { activo: [`fila.${destino.id}`] });
		while (this.camino[0] !== this.origen) {
			const v = this.vertice(this.camino[0]);
			const previo = this.vertice(this.previo[v.id]);
			const pregunta = this.preguntaDeQuienViene(v);
			this.camino.unshift(previo.id);
			this.contarPaso('camino.atras', { v, previo, ...pregunta.datos }, { activo: [`previo.${v.id}`] }, pregunta.extra);
		}
		const distancia = this.distancia[destino.id].v;
		this.contarPaso('camino.fin', { origen, destino, camino: escribirCamino(this.camino), distancia });
		this.compararConMenosAristas(destino, distancia);
	}

	/** Solo se pregunta si hay varios vértices desde los que se podría haber llegado. */
	preguntaDeQuienViene(v) {
		const posibles = this.vertices.map(x => x.id).filter(x => this.aristaEntre(x, v.id) && !this.camino.includes(x));
		return posibles.length < 2 ? {} : this.elegirEntre(posibles, this.previo[v.id]);
	}

	/** Si había un camino con menos aristas pero más largo, merece la pena verlo. */
	compararConMenosAristas(destino, distancia) {
		const corto = this.caminoConMenosAristas(destino.id);
		const aristas = this.aristasDe(corto);
		const coste = aristas.reduce((suma, e) => suma + e.peso, 0);
		if (corto.length < this.camino.length && coste > distancia) {
			const propias = this.aristasDe(this.camino);
			this.contarPaso('menosAristas', { corto: escribirCamino(corto), coste, distancia }, { comparando: aristas.filter(e => !propias.includes(e)) });
		}
	}

	/** El que daría un recorrido en anchura, que no mira los pesos. */
	caminoConMenosAristas(destino) {
		const caminos = [[this.origen]];
		const vistos = new Set([this.origen]);
		for (const camino of caminos) {
			if (camino.at(-1) === destino) {
				return camino;
			}
			for (const { vertice } of this.vecinos(camino.at(-1))) {
				if (!vistos.has(vertice.id)) {
					vistos.add(vertice.id);
					caminos.push([...camino, vertice.id]);
				}
			}
		}
		return [];
	}

	aristasDe(camino) {
		return camino.slice(1).map((v, i) => this.aristaEntre(camino[i], v));
	}

	// ---- Lo que se señala -----------------------------------------------------

	/** Un paso con lo que se ve siempre, más las marcas propias de ese momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { ...(this.camino.length ? this.marcasDelCamino() : this.marcas()), ...marcas }, extra);
	}

	marcas() {
		return {
			visitado: this.definitivos.flatMap(v => [v, `fila.${v}`, `previo.${v}`, `dist.${v}`]),
			frontera: this.cola.map(f => f.v).filter(v => !this.definitivos.includes(v)),
			solucion: this.aristas.filter(e => this.esDelArbol(e))
		};
	}

	marcasDelCamino() {
		return { solucion: [...this.camino, ...this.aristasDe(this.camino)] };
	}

	/** ¿Se llega por ella a algún vértice definitivo? */
	esDelArbol(arista) {
		return this.definitivos.some(v => v !== this.origen && this.aristaEntre(this.previo[v], v) === arista);
	}

	describir() {
		if (this.vertices.length === 0) {
			return super.describir();
		}
		if (this.camino.length > 0) {
			return `Camino más corto de ${this.origen} a ${this.camino.at(-1)}: ${this.camino.join(', ')}. Mide ${mostrar(this.distancia[this.camino.at(-1)].v)}.`;
		}
		if (this.origen !== null) {
			const partes = this.vertices.map(({ id }) => (id in this.distancia ? `${id} a ${mostrar(this.distancia[id].v)}${id in this.previo ? ` por ${this.previo[id]}` : ''}` : `${id} sin camino`));
			return `Distancias conocidas desde ${this.origen}: ${partes.join('; ')}.`;
		}
		const aristas = this.aristas.map(e => `${e.de} ${this.dirigido ? 'hacia' : 'con'} ${e.a}, peso ${mostrar(e.peso)}`);
		return `Grafo ${this.dirigido ? 'dirigido' : 'no dirigido'}: ${aristas.join('; ') || 'sin aristas'}.`;
	}
}

/** Sin mover fichas: cada mejora añade otra y las viejas se tiran al salir. */
export class DijkstraConRepetidas extends Dijkstra {
	encolar(v, d) {
		return this.colocar({ id: this.id('f'), v, d });
	}

	sacar() {
		const [ficha] = this.cola;
		if (!this.definitivos.includes(ficha.v)) {
			return super.sacar();
		}
		this.contar('viejas');
		this.contarPaso('sale.vieja', { vertice: this.vertice(ficha.v), vieja: ficha.d, buena: this.distancia[ficha.v].v }, { borrar: [ficha] }, { respuesta: 1 });
		this.cola.shift();
		return null;
	}

	get claveMejora() { return 'mejora.copia'; }
}

const senalarFalsas = vertices => vertices.flatMap(v => [v, `dist.${v.id}`]);

/** El mismo algoritmo donde no debe usarse, para ver cómo se equivoca. */
export class DijkstraConNegativos extends Dijkstra {
	crear({ ejemplo = 'engano' } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	get claveSaltar() { return 'saltar.confiado'; }

	saltarDefinitivos(actual, vecinos) {
		const mejora = ({ vertice, arista }) => this.distancia[actual.id].v + arista.peso < this.distancia[vertice.id].v;
		super.saltarDefinitivos(actual, vecinos.filter(n => !mejora(n)));
		for (const { vertice: vecino, arista } of vecinos.filter(mejora)) {
			const antes = this.distancia[vecino.id].v;
			const propuesta = this.proponer(actual, vecino, arista);
			this.contar('aristas');
			this.contarPaso('tarde', { actual, vecino, cuenta: propuesta.cuenta, total: propuesta.v, antes }, { activo: [actual], comparando: [arista, propuesta], error: [vecino, `dist.${vecino.id}`] }, { respuesta: 1 });
		}
	}

	terminar() {
		const reales = this.distanciasReales();
		const falsas = this.vertices.filter(v => v.id in this.distancia && this.distancia[v.id].v !== reales[v.id]);
		const sinFin = falsas.filter(v => reales[v.id] === -Infinity);
		const equivocadas = falsas.filter(v => !sinFin.includes(v));
		if (falsas.length === 0) {
			this.terminarBien();
		}
		if (equivocadas.length > 0) {
			this.ponerAlLado(equivocadas, reales);
			this.contarPaso('negativo.falso', { falsas: equivocadas }, { error: senalarFalsas(equivocadas) });
		}
		if (sinFin.length > 0) {
			this.ponerAlLado(falsas, reales);
			this.contarPaso('negativo.sinFin', { falsas: sinFin }, { error: senalarFalsas(falsas) });
		}
	}

	terminarBien() {
		if (this.aristas.every(e => e.peso >= 0)) {
			super.terminar();
			return;
		}
		this.contarPaso('negativo.suerte', { origen: this.vertice(this.origen) });
	}

	/** Junto a cada distancia de la tabla, la que debería tener. */
	ponerAlLado(vertices, reales) {
		this.propuestas = Object.fromEntries(vertices.map(v => [v.id, this.dato(reales[v.id])]));
	}

	/**
	 * Repasa todas las aristas una y otra vez, sin dar nada por definitivo. Lo que
	 * sigue bajando después de tantas vueltas como vértices, baja sin fin.
	 */
	distanciasReales() {
		const d = { [this.origen]: 0 };
		const n = this.vertices.length;
		for (let vuelta = 1; vuelta <= 2 * n; vuelta++) {
			for (const { de, a, peso } of this.aristas) {
				if (de in d && d[de] + peso < (d[a] ?? Infinity)) {
					d[a] = vuelta < n ? d[de] + peso : -Infinity;
				}
			}
		}
		return d;
	}
}
