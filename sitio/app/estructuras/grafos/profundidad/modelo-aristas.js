import { enumerar } from '../../../nucleo/textos.js';
import { Recursivo } from './modelo.js';

/** Las cuatro clases, con el nombre que se lee en el dibujo. */
export const CLASES = { arbol: 'De árbol', atras: 'Hacia atrás', delante: 'Hacia delante', cruzada: 'Cruzada' };
const SIN_ARBOL = ['atras', 'delante', 'cruzada'];
/** Las que se nombran al final. En un grafo muy tupido puede haber decenas. */
const NOMBRADAS = 6;

/**
 * El mismo recorrido, pero mirando las aristas de una en una. La clase de cada
 * una depende de cómo esté el vértice al que lleva: nuevo, abierto o terminado.
 */
export class Clasificador extends Recursivo {
	limpiar() {
		super.limpiar();
		// Arista → clase.
		this.clase = {};
	}

	/** Empieza donde se pida y sigue con los que queden: así ninguna arista se escapa. */
	clasificar({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.empezar(inicio, 'clase.inicio');
		for (const v of this.vertices) {
			if (!this.entro(v)) {
				this.empezar(v, 'clase.otro');
			}
		}
		this.terminar();
	}

	empezar(v, clave) {
		this.entrar(v);
		this.contarPaso(clave, { v, momento: this.reloj });
		this.visitar(v);
		this.salir(v);
		this.contarPaso('clase.ultimo', { actual: v, momento: this.reloj });
	}

	visitar(v) {
		for (const { vertice: vecino, arista } of this.vecinos(v.id)) {
			this.contar('aristas');
			// Sin sentidos, cada arista aparece desde sus dos extremos: vale la primera.
			if (arista.id in this.clase) {
				continue;
			}
			const datos = { actual: v, vecino, arista: this.nombrar(arista, v), momentoActual: this.entrada[v.id], momentoVecino: this.entrada[vecino.id] };
			this.clase[arista.id] = this.claseHacia(v, vecino);
			if (this.clase[arista.id] !== 'arbol') {
				this.anotar(arista, datos);
				continue;
			}
			this.arbol.push(arista.id);
			this.entrar(vecino);
			this.contarPaso('clase.arbol', { ...datos, momento: this.reloj }, { nuevo: [arista] });
			this.visitar(vecino);
			this.volver(vecino, v);
		}
	}

	claseHacia(v, vecino) {
		if (!this.entro(vecino)) {
			return 'arbol';
		}
		if (this.abierto(vecino)) {
			return 'atras';
		}
		return this.entrada[v.id] < this.entrada[vecino.id] ? 'delante' : 'cruzada';
	}

	anotar(arista, datos) {
		const clase = this.clase[arista.id];
		// Sin sentidos solo puede ser hacia atrás: no hay nada que adivinar.
		const respuesta = this.dirigido ? { correcta: SIN_ARBOL.indexOf(clase), opciones: SIN_ARBOL.map(c => CLASES[c]) } : undefined;
		this.contarPaso(`clase.${clase}`, datos, { activo: [datos.actual, arista], comparando: [datos.vecino] }, { respuesta });
	}

	volver(v, padre) {
		this.salir(v);
		this.contarPaso(this.dirigido ? 'clase.sale' : 'clase.saleSinFlechas', { actual: v, padre, momento: this.reloj });
	}

	terminar() {
		const n = this.cuantas();
		const sinCiclos = this.aristas.length > 0 ? 'clase.finLimpio' : 'clase.finSinAristas';
		const clave = n.atras > 0 ? 'clase.finCiclo' : sinCiclos;
		const atrasadas = this.aristas.filter(e => this.clase[e.id] === 'atras').map(e => this.nombrar(e).texto);
		if (atrasadas.length > NOMBRADAS) {
			atrasadas.push(`${atrasadas.splice(NOMBRADAS - 1).length} más`);
		}
		this.contarPaso(clave, { ...n, atrasadas: enumerar(atrasadas) });
	}

	/** Cuántas aristas hay ya de cada clase. */
	cuantas() {
		const clases = Object.values(this.clase);
		return Object.fromEntries(Object.keys(CLASES).map(c => [c, clases.filter(x => x === c).length]));
	}

	/** Cómo se lee una arista. Sin sentidos, desde el vértice en el que estamos. */
	nombrar(arista, desde = this.vertice(arista.de)) {
		const hasta = arista.de === desde.id ? arista.a : arista.de;
		return { texto: desde.id + (this.dirigido ? '→' : '–') + hasta, id: arista.id };
	}

	describir() {
		const con = Object.entries(this.clase).map(([id, clase]) => `${this.nombrar(this.aristas.find(e => e.id === id)).texto} ${CLASES[clase].toLowerCase()}`);
		return con.length ? `${super.describir()} Aristas: ${con.join('; ')}.` : super.describir();
	}
}
