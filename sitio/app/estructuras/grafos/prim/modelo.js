import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/**
 * Prim: un único árbol que crece desde un vértice. En cada vuelta entra la arista
 * más barata de la frontera, y con ella el vértice que tenía fuera.
 */
export class Prim extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo } = {}) {
		super.crear({ ejemplo, dirigido: false });
	}

	/** Todo lo que sigue guarda identificadores de vértices o de aristas. */
	limpiar() {
		// Los vértices del árbol, por orden de llegada: el primero es el de partida.
		this.dentro = [];
		this.elegidas = [];
		// Las aristas que salen del árbol, por orden de llegada.
		this.frontera = [];
		// Las que salieron de la frontera sin ser elegidas.
		this.descartadas = [];
		// El último camino que se ha pedido entre dos vértices.
		this.camino = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	construir({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.dentro = [origen];
		this.contarPaso('inicio', { origen: inicio }, { nuevo: [inicio] });
		this.ampliarFrontera(inicio);
		while (this.frontera.length > 0) {
			const nuevo = this.elegir();
			this.quitarSobrantes(nuevo);
			this.ampliarFrontera(nuevo);
		}
		this.terminar(inicio);
	}

	/** El camino que une a dos vértices dentro del árbol, y si hay otro más corto. */
	irPorElArbol({ de, a }) {
		this.camino = [];
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (!this.dentro.includes(de) || !this.dentro.includes(a)) {
			const falta = this.dentro.includes(de) ? w : v;
			this.contarPaso(this.dentro.length === 0 ? 'ir.sinArbol' : 'ir.fuera', { falta });
			return;
		}
		if (de === a) {
			this.contarPaso('ir.mismo', { v }, { activo: [v] });
			return;
		}
		this.camino = this.caminoMasBarato(de, a, this.elegidas).vertices;
		this.contarPaso('ir.camino', { de: v, a: w, camino: escribirCamino(this.camino), peso: this.pesoDe(this.camino) }, { activo: this.senalarCamino() });
		this.compararConElMejor(v, w);
	}

	// ---- Las partes del algoritmo ---------------------------------------------

	/** Entra la más barata de la frontera; si hay empate, la que llegó antes. Devuelve el vértice que trae consigo. */
	elegir() {
		const candidatas = this.frontera.map(id => this.arista(id));
		const minimo = Math.min(...candidatas.map(e => e.peso));
		const iguales = candidatas.filter(e => e.peso === minimo);
		const arista = iguales[0];
		// Con una sola candidata, o si varias valen, no hay nada que adivinar.
		const pregunta = candidatas.length > 1 && iguales.length === 1 ? this.preguntarCual(arista) : {};
		const nuevo = this.vertice(this.dentro.includes(arista.de) ? arista.a : arista.de);

		const clave = this.frontera.length === 1 ? 'elige.unica' : iguales.length > 1 ? 'elige.empate' : 'elige';
		this.frontera = this.frontera.filter(id => id !== arista.id);
		this.elegidas.push(arista.id);
		this.dentro.push(nuevo.id);
		this.contarPaso(clave, { arista: nombrar(arista), peso: arista.peso, nuevo, iguales: escribir(iguales), origen: this.vertice(this.dentro[0]), ...pregunta.datos }, { nuevo: [arista, fila(arista), nuevo] }, pregunta.extra);
		return nuevo;
	}

	/** Las que unían el árbol con el recién llegado ya no llevan a nadie nuevo. */
	quitarSobrantes(nuevo) {
		const sobran = this.vecinos(nuevo.id).map(n => n.arista).filter(e => this.frontera.includes(e.id));
		if (sobran.length === 0) {
			return;
		}
		const marcas = { borrar: sobran.flatMap(e => [e, fila(e)]) };
		this.contar('aristas', sobran.length);
		if (sobran.length === 1) {
			const pregunta = this.preguntarCualSobra(sobran[0]);
			this.contarPaso('sobra', { arista: nombrar(sobran[0]), nuevo, ...pregunta.datos }, marcas, pregunta.extra);
		}
		else {
			this.contarPaso('sobran', { aristas: escribir(sobran) }, marcas);
		}
		this.frontera = this.frontera.filter(id => !sobran.some(e => e.id === id));
		this.descartadas.push(...sobran.map(e => e.id));
	}

	/** Entran en la frontera las aristas del recién llegado hacia los de fuera. */
	ampliarFrontera(nuevo) {
		const salen = this.vecinos(nuevo.id).filter(n => !this.dentro.includes(n.vertice.id)).map(n => n.arista);
		if (salen.length === 0) {
			return;
		}
		this.contar('aristas', salen.length);
		this.frontera.push(...salen.map(e => e.id));
		this.contarPaso(this.dentro.length === 1 ? 'frontera.primera' : 'frontera.crece', { nuevo, aristas: escribir(salen) }, { activo: salen.flatMap(e => [e, fila(e)]) });
	}

	terminar(origen) {
		const datos = { origen, peso: this.pesoTotal(), cuantas: this.elegidas.length };
		const faltan = this.vertices.filter(v => !this.dentro.includes(v.id));
		if (faltan.length === 0) {
			this.contarPaso(this.vertices.length === 1 ? 'fin.unSolo' : 'fin.todos', datos);
		}
		else {
			this.contarPaso(this.elegidas.length === 0 ? 'fin.aislado' : 'fin.faltan', { ...datos, faltan: escribir(faltan) }, { descartado: [...this.descartadas, ...faltan] });
		}
	}

	compararConElMejor(v, w) {
		const mejor = this.caminoMasBarato(v.id, w.id, this.aristas.map(e => e.id));
		const datos = { de: v, a: w, peso: this.pesoDe(this.camino) };
		if (mejor.peso === datos.peso) {
			// Si no quedó ninguna arista fuera, no hay nada que adivinar.
			this.contarPaso('ir.igual', datos, { activo: this.senalarCamino() }, { respuesta: this.descartadas.length > 0 ? 0 : undefined });
			return;
		}
		this.contarPaso('ir.rodeo', { ...datos, mejor: escribirCamino(mejor.vertices), pesoMejor: mejor.peso }, { activo: this.senalarCamino(), comparando: this.aristasDe(mejor.vertices) }, { respuesta: 1 });
	}

	// ---- Predecir -------------------------------------------------------------

	/**
	 * Entre las de la frontera se cuela la más barata de las que no la tocan, si
	 * pesa menos que la buena: es la que elegiría Kruskal.
	 */
	preguntarCual(correcta) {
		const otras = this.frontera.filter(id => id !== correcta.id).map(id => this.arista(id)).sort((e, f) => e.peso - f.peso).slice(0, 2);
		const lejos = this.aristas.filter(e => !this.dentro.includes(e.de) && !this.dentro.includes(e.a) && e.peso < correcta.peso);
		const trampa = lejos.sort((e, f) => e.peso - f.peso).slice(0, 1);
		return this.elegirEntre([correcta, ...otras, ...trampa], correcta);
	}

	/** Cuál de la frontera deja de servir, si hay alguna otra que sí sirva. */
	preguntarCualSobra(correcta) {
		const otras = this.frontera.filter(id => id !== correcta.id).slice(0, 2).map(id => this.arista(id));
		return this.elegirEntre([correcta, ...otras], correcta);
	}

	/** Una pregunta cuyas opciones son aristas, en orden alfabético. */
	elegirEntre(aristas, correcta) {
		if (aristas.length < 2) {
			return {};
		}
		const opciones = aristas.map(e => ({ ...nombrar(e), peso: e.peso })).sort((p, q) => (p.texto < q.texto ? -1 : 1));
		return {
			datos: Object.fromEntries(opciones.map((o, i) => [`opcion${i}`, { texto: `${o.texto}, de peso ${o.peso}`, id: o.id }])),
			extra: { respuesta: { correcta: opciones.findIndex(o => o.id === correcta.id), opciones: opciones.map((_, i) => `{opcion${i}}`) } }
		};
	}

	// ---- Consultas ------------------------------------------------------------

	arista(id) {
		return this.aristas.find(e => e.id === id);
	}

	pesoTotal() {
		return this.elegidas.reduce((suma, id) => suma + this.arista(id).peso, 0);
	}

	aristasDe(camino) {
		return camino.slice(1).map((v, i) => this.aristaEntre(camino[i], v));
	}

	/** Los dos extremos y las aristas del camino pedido. */
	senalarCamino() {
		return [this.camino[0], this.camino.at(-1), ...this.aristasDe(this.camino)];
	}

	pesoDe(camino) {
		return this.aristasDe(camino).reduce((suma, e) => suma + e.peso, 0);
	}

	/** El camino más barato usando solo las aristas permitidas: { vertices, peso }. */
	caminoMasBarato(de, a, permitidas) {
		const mejores = { [de]: { vertices: [de], peso: 0 } };
		const probar = (desde, hasta, peso) => {
			const base = mejores[desde];
			if (base && base.peso + peso < (mejores[hasta]?.peso ?? Infinity)) {
				mejores[hasta] = { vertices: [...base.vertices, hasta], peso: base.peso + peso };
			}
		};
		// Un camino tiene menos aristas que vértices hay: bastan esas vueltas.
		this.vertices.forEach(() => permitidas.map(id => this.arista(id)).forEach(e => {
			probar(e.de, e.a, e.peso);
			probar(e.a, e.de, e.peso);
		}));
		return mejores[a];
	}

	/** Un paso con lo que se señala siempre, más las marcas propias del momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { solucion: [...this.dentro, ...this.elegidas], descartado: this.descartadas, frontera: this.frontera, ...marcas }, extra);
	}

	describir() {
		if (this.dentro.length === 0) {
			const aristas = this.aristas.map(e => `${nombrar(e).texto}, peso ${e.peso}`);
			return this.vertices.length === 0 ? super.describir() : `Grafo no dirigido. Vértices: ${this.vertices.map(v => v.id).join(', ')}. Aristas: ${aristas.join('; ') || 'ninguna'}.`;
		}
		const lista = ids => ids.map(id => `${nombrar(this.arista(id)).texto}, peso ${this.arista(id).peso}`).join('; ') || 'ninguna';
		return `Árbol desde ${this.dentro[0]}, con ${this.dentro.join(', ')}. Aristas elegidas: ${lista(this.elegidas)}. Peso total: ${this.pesoTotal()}. En la frontera: ${lista(this.frontera)}.`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** Sin sentido: A–C y C–A son la misma, y se escribe en orden alfabético. */
export const nombrar = e => ({ texto: [e.de, e.a].sort().join('–'), id: e.id });
/** La ficha de una arista, que pasa de la frontera al árbol. */
export const fila = e => `fila.${e.id}`;

const escribirCamino = vertices => vertices.join(' → ');

/** Un guion que no deja que la frase se parta por él, entre una letra y la otra. */
const GUION = '\u2060–\u2060';

/** «A, B y C», con vértices o con aristas. */
function escribir(cosas) {
	return enumerar(cosas.map(c => c.v ?? nombrar(c).texto.replace('–', GUION)).sort());
}
