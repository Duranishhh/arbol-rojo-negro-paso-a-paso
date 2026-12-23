import { EJEMPLOS, GrafoEditable } from '../../_comun/grafo.js';

const SIETE = EJEMPLOS.barrio.vertices;
const DOS_PARTES = EJEMPLOS.dosPartes.vertices;

const PEAJES = {
	titulo: 'Calles con y sin peaje',
	vertices: SIETE,
	aristas: [['A', 'B', 1], ['A', 'C', 0], ['B', 'C', 1], ['B', 'D', 0], ['C', 'E', 1], ['D', 'E', 0], ['D', 'F', 1], ['E', 'F', 0], ['F', 'G', 1]]
};

/** Grafos cuyas aristas pesan 0 o 1. */
export const GRAFOS_CERO_UNO = {
	peajes: PEAJES,
	muros: {
		titulo: 'Nueve salas y sus muros',
		vertices: { A: [-170, -105], B: [0, -105], C: [170, -105], D: [-170, 0], E: [0, 0], F: [170, 0], G: [-170, 105], H: [0, 105], I: [170, 105] },
		aristas: [['A', 'B', 1], ['B', 'C', 1], ['A', 'D', 0], ['B', 'E', 1], ['C', 'F', 0], ['D', 'E', 1], ['E', 'F', 1], ['D', 'G', 0], ['E', 'H', 1], ['F', 'I', 0], ['G', 'H', 0], ['H', 'I', 0]]
	},
	unos: { ...PEAJES, titulo: 'Todas pesan 1', aristas: PEAJES.aristas.map(([de, a]) => [de, a, 1]) },
	dosPartes: {
		titulo: 'Dos partes separadas',
		vertices: DOS_PARTES,
		aristas: [['A', 'B', 1], ['A', 'C', 0], ['B', 'D', 0], ['C', 'D', 1], ['E', 'F', 1], ['F', 'G', 0], ['E', 'G', 1]]
	}
};

/** Grafos con pesos enteros de 0 a 5. */
export const GRAFOS_DIAL = {
	ruta: {
		titulo: 'Siete vértices',
		vertices: SIETE,
		aristas: [['A', 'B', 4], ['A', 'C', 1], ['B', 'C', 1], ['B', 'D', 3], ['C', 'E', 4], ['D', 'E', 1], ['D', 'F', 4], ['E', 'F', 2], ['F', 'G', 3]]
	},
	desvio: {
		titulo: 'Directo o dando un rodeo',
		vertices: { A: [-190, 0], B: [-75, -95], C: [75, -95], D: [0, 95], E: [190, 0] },
		aristas: [['A', 'B', 1], ['B', 'C', 0], ['C', 'E', 2], ['A', 'D', 3], ['D', 'E', 0], ['A', 'E', 5]]
	},
	peajes: { ...PEAJES, titulo: 'Solo pesos 0 y 1' },
	dosPartes: {
		titulo: 'Dos partes separadas',
		vertices: DOS_PARTES,
		aristas: [['A', 'B', 3], ['A', 'C', 1], ['B', 'D', 2], ['C', 'D', 5], ['E', 'F', 4], ['F', 'G', 2], ['E', 'G', 2]]
	}
};

/**
 * Lo que comparten las dos variantes. Cada una decide dónde espera una ficha
 * { id, v, d }, el vértice y su distancia, y cuál es la siguiente en salir.
 */
class AnchuraConPesos extends GrafoEditable {
	static conPeso = true;

	limpiar() {
		this.origen = null;
		this.destino = null;
		// La mejor distancia conocida de cada vértice, y de quién se viene.
		this.distancia = {};
		this.previo = {};
		this.definitivos = [];
		// El vértice que acaba de salir, mientras se miran sus aristas.
		this.actual = null;
		this.camino = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	recorrer({ origen }) {
		if (this.empezar(origen)) {
			this.buscar(null);
			this.terminar();
		}
	}

	/** Como recorrer, pero se detiene en cuanto sale el destino. */
	irA({ origen, destino }) {
		if (!this.empezar(origen, destino)) {
			return;
		}
		const meta = this.vertice(destino);
		if (this.buscar(destino)) {
			this.contarPaso('llega', { destino: meta, distancia: this.distancia[destino] }, { encontrado: [meta] });
			this.leerCamino(meta);
			return;
		}
		this.contarPaso('sinCamino', { origen: this.vertice(origen), destino: meta }, { descartado: [meta] });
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
		this.preparar();
		this.origen = origen;
		this.destino = destino;
		this.distancia[origen] = 0;
		const ficha = this.ponerFicha(origen, 0, 0);
		this.contarPaso(this.claves.inicio, { origen: this.vertice(origen) }, { nuevo: [ficha] });
		return true;
	}

	/** Lo que haga falta montar antes de salir. */
	preparar() {}

	/** Saca fichas hasta que se acaban o sale el destino. Dice si ha salido. */
	buscar(destino) {
		while (this.fichas().length > 0) {
			const actual = this.sacar();
			if (actual && actual.id === destino) {
				return true;
			}
			if (actual) {
				this.explorar(actual);
			}
		}
		return false;
	}

	/** Devuelve el vértice que sale, o null si la ficha era vieja. */
	sacar() {
		const cola = this.dondeToca();
		const [ficha] = cola;
		const vertice = this.vertice(ficha.v);
		if (this.definitivos.includes(ficha.v)) {
			this.contar('viejas');
			this.contarPaso('vieja', { vertice, vieja: ficha.d, buena: this.distancia[ficha.v] }, { borrar: [ficha] }, { respuesta: 1 });
			cola.shift();
			return null;
		}
		cola.shift();
		this.actual = vertice.id;
		this.definitivos.push(vertice.id);
		this.contar('visitas');
		this.contarPaso(this.claves.sale, { actual: vertice, distancia: ficha.d, cubeta: this.turno }, { activo: [vertice] });
		return vertice;
	}

	explorar(actual) {
		const vecinos = this.vecinos(actual.id);
		const cerrados = vecinos.filter(n => this.definitivos.includes(n.vertice.id));
		if (vecinos.length === 0) {
			this.contarPaso('sinVecinos', { actual }, { activo: [actual] });
		}
		this.saltarDefinitivos(actual, cerrados);
		vecinos.filter(n => !cerrados.includes(n)).forEach(n => this.mirarVecino(actual, n));
		this.actual = null;
	}

	/** Si el único es aquel del que venimos, no hace falta ni contarlo. */
	saltarDefinitivos(actual, vecinos) {
		this.contar('aristas', vecinos.length);
		const deSobra = vecinos.map(n => n.arista).filter(e => !this.esDelArbol(e));
		if (deSobra.length > 0) {
			this.contarPaso('saltar', { actual, vecinos: vecinos.map(n => n.vertice) }, { activo: [actual], descartado: deSobra });
		}
	}

	mirarVecino(actual, { vertice: vecino, arista }) {
		this.contar('aristas');
		const base = this.distancia[actual.id];
		const total = base + arista.peso;
		const antes = this.distancia[vecino.id];
		const datos = { actual, vecino, peso: arista.peso, cuenta: `${base} + ${arista.peso} = ${total}`, total, antes };
		if (antes !== undefined && total >= antes) {
			this.contarPaso('noMejora', datos, { activo: [actual], descartado: [arista] }, { respuesta: 1 });
			return;
		}
		const pregunta = antes === undefined ? this.preguntaDondeEntra(total, arista.peso) : { extra: { respuesta: 0 } };
		const clave = antes === undefined ? this.claveDescubrir(total, arista.peso) : this.claves.mejora;
		this.distancia[vecino.id] = total;
		this.previo[vecino.id] = actual.id;
		const ficha = this.ponerFicha(vecino.id, total, arista.peso);
		if (antes !== undefined) {
			this.contar('mejoras');
		}
		this.contarPaso(clave, { ...datos, ...this.datosDelSitio(total), ...pregunta.datos }, { activo: [actual], nuevo: [vecino, arista, ficha] }, pregunta.extra);
		this.avisarSiEsDestino(vecino, base);
	}

	datosDelSitio() {
		return {};
	}

	/** Si está tan cerca como el que acaba de salir, ya no puede mejorar: no hay de qué avisar. */
	avisarSiEsDestino(vecino, base) {
		const distancia = this.distancia[vecino.id];
		if (vecino.id === this.destino && distancia > base) {
			this.contarPaso('aunNo', { destino: vecino, distancia }, { activo: [vecino] }, { respuesta: 1 });
		}
	}

	terminar() {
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

	leerCamino(destino) {
		const origen = this.vertice(this.origen);
		this.camino = [destino.id];
		while (this.camino[0] !== this.origen) {
			this.camino.unshift(this.previo[this.camino[0]]);
		}
		this.contarPaso(destino === origen ? 'camino.mismo' : 'camino', { origen, destino, camino: this.camino.join(' → '), distancia: this.distancia[destino.id] });
	}

	// ---- Lo que se señala -----------------------------------------------------

	/** Un paso con lo que se ve siempre, más las marcas propias de ese momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { ...(this.camino.length ? this.marcasDelCamino() : this.marcas()), ...marcas }, extra);
	}

	marcas() {
		return {
			visitado: [...this.definitivos],
			frontera: Object.keys(this.distancia).filter(v => !this.definitivos.includes(v)),
			solucion: this.aristas.filter(e => this.esDelArbol(e))
		};
	}

	marcasDelCamino() {
		return { solucion: [...this.camino, ...this.camino.slice(1).map((v, i) => this.aristaEntre(this.camino[i], v))] };
	}

	/** ¿Se llega por ella a algún vértice definitivo? */
	esDelArbol(arista) {
		return this.definitivos.some(v => v !== this.origen && this.aristaEntre(this.previo[v], v) === arista);
	}

	esVieja(ficha) {
		return this.definitivos.includes(ficha.v) || this.distancia[ficha.v] !== ficha.d;
	}

	describir() {
		if (this.vertices.length === 0) {
			return super.describir();
		}
		if (this.camino.length > 0) {
			return `Camino de ${this.origen} a ${this.camino.at(-1)}: ${this.camino.join(', ')}. Mide ${this.distancia[this.camino.at(-1)]}.`;
		}
		if (this.origen !== null) {
			const partes = this.vertices.map(({ id }) => (id in this.distancia ? `${id} a ${this.distancia[id]}` : `${id} sin camino`));
			return `Distancias conocidas desde ${this.origen}: ${partes.join('; ')}. ${this.describirEspera()}`;
		}
		const aristas = this.aristas.map(e => `${e.de} ${this.dirigido ? 'hacia' : 'con'} ${e.a}, peso ${e.peso}`);
		return `Grafo ${this.dirigido ? 'dirigido' : 'no dirigido'}: ${aristas.join('; ') || 'sin aristas'}.`;
	}
}

const nombrar = fichas => fichas.map(f => `${f.v} con ${f.d}`).join(', ');

/** Pesos 0 y 1: basta una cola en la que se entra por los dos extremos. */
export class CeroUno extends AnchuraConPesos {
	static ejemplos = GRAFOS_CERO_UNO;

	get claves() { return { inicio: 'inicio', sale: 'sale', mejora: 'mejora' }; }

	limpiar() {
		super.limpiar();
		this.bicola = [];
	}

	fichas() {
		return this.bicola;
	}

	dondeToca() {
		return this.bicola;
	}

	ponerFicha(v, d, peso) {
		const ficha = { id: this.id('f'), v, d };
		if (peso === 0) {
			this.bicola.unshift(ficha);
		}
		else {
			this.bicola.push(ficha);
		}
		return ficha;
	}

	claveDescubrir(total, peso) {
		return peso === 0 ? 'descubrir.frente' : 'descubrir.final';
	}

	/** Con la bicola vacía, los dos extremos son el mismo sitio. */
	preguntaDondeEntra(total, peso) {
		return this.bicola.length === 0 ? {} : { extra: { respuesta: peso } };
	}

	describirEspera() {
		return this.bicola.length === 0 ? 'Bicola vacía.' : `Bicola, del frente al final: ${nombrar(this.bicola)}.`;
	}
}

/** Algoritmo de Dial: una cubeta por distancia, y se reutilizan dando vueltas. */
export class Dial extends AnchuraConPesos {
	static ejemplos = GRAFOS_DIAL;

	get claves() { return { inicio: 'dial.inicio', sale: 'dial.sale', mejora: 'dial.mejora' }; }

	limpiar() {
		super.limpiar();
		this.cubetas = [];
		// La cubeta que se está vaciando y la distancia que guarda ahora.
		this.turno = 0;
		this.lejos = 0;
	}

	preparar() {
		const maximo = Math.max(0, ...this.aristas.map(e => e.peso));
		this.cubetas = Array.from({ length: maximo + 1 }, () => []);
		this.paso(maximo === 0 ? 'dial.unaCubeta' : 'dial.cubetas', { maximo, cuantas: maximo + 1 });
	}

	fichas() {
		return this.cubetas.flat();
	}

	ponerFicha(v, d) {
		const ficha = { id: this.id('f'), v, d };
		this.cubetas[this.cubetaDe(d)].push(ficha);
		return ficha;
	}

	cubetaDe(d) {
		return d % this.cubetas.length;
	}

	/** La distancia que guarda ahora cada cubeta: crece desde la del turno y da la vuelta. */
	distanciaDeCubeta(i) {
		const n = this.cubetas.length;
		return this.lejos + (i - this.turno + n) % n;
	}

	dondeToca() {
		if (this.cubetas[this.turno].length === 0) {
			this.avanzar();
		}
		return this.cubetas[this.turno];
	}

	avanzar() {
		const n = this.cubetas.length;
		const de = this.turno;
		const conFichas = this.cubetas.map((c, i) => i).filter(i => this.cubetas[i].length > 0);
		let saltos = 1;
		while (this.cubetas[(de + saltos) % n].length === 0) {
			saltos++;
		}
		this.contar('avances', saltos);
		this.turno = (de + saltos) % n;
		this.lejos += saltos;
		const pregunta = conFichas.length > 1 ? this.elegirCubeta(conFichas, this.turno) : {};
		this.contarPaso(this.turno < de ? 'dial.vuelta' : 'dial.avanza', { de, cubeta: this.turno, ultima: n - 1, distancia: this.lejos, ...pregunta.datos }, { activo: [`cubeta[${this.turno}]`] }, pregunta.extra);
	}

	/** Una pregunta cuyas opciones son números de cubeta. */
	elegirCubeta(cubetas, correcta) {
		const otras = cubetas.filter(i => i !== correcta).slice(0, 3);
		const opciones = [correcta, ...otras].sort((a, b) => a - b);
		return {
			datos: Object.fromEntries(opciones.map((i, k) => [`opcion${k}`, i])),
			extra: { respuesta: { correcta: opciones.indexOf(correcta), opciones: opciones.map((_, k) => `La {opcion${k}}`) } }
		};
	}

	claveDescubrir(total) {
		return total < this.cubetas.length ? 'dial.descubrir' : 'dial.descubrir.vuelta';
	}

	/** Mientras la distancia coincide con el número de la cubeta no hay nada que pensar. */
	preguntaDondeEntra(total) {
		const n = this.cubetas.length;
		if (total < n) {
			return {};
		}
		const cubeta = this.cubetaDe(total);
		return this.elegirCubeta([...new Set([n - 1, (cubeta + 1) % n, 0])].filter(i => i !== cubeta).slice(0, 2), cubeta);
	}

	datosDelSitio(total) {
		return { cubeta: this.cubetaDe(total), ultima: this.cubetas.length - 1, cuantas: this.cubetas.length };
	}

	describirEspera() {
		const partes = this.cubetas.map((c, i) => [i, c]).filter(([, c]) => c.length > 0).map(([i, c]) => `cubeta ${i}, ${nombrar(c)}`);
		return partes.length === 0 ? 'Cubetas vacías.' : `En espera: ${partes.join('; ')}.`;
	}
}
