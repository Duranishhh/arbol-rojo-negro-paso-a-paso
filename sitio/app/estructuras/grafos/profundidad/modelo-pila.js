import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';
import { claveFinal, nombres } from './modelo.js';

/**
 * El mismo recorrido sin llamadas: una pila de vértices por visitar. Un vértice
 * puede estar apilado varias veces, y se da por visitado al sacarlo.
 */
export class ConPila extends GrafoEditable {
	static ejemplos = GRAFOS;

	crear({ apilar = 'alfabetico', ...resto } = {}) {
		this.alReves = apilar === 'inverso';
		super.crear(resto);
	}

	limpiar() {
		// Lo que espera: { id, v, por }. «por» es quien lo apiló.
		this.pila = [];
		// Las mismas fichas, por orden de visita.
		this.orden = [];
		this.arbol = [];
	}

	recorrer({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.pila.push({ id: this.id('p'), v: origen, por: null });
		this.contarPaso('pila.inicio', { origen: inicio });
		while (this.pila.length > 0) {
			if (this.visitado(this.pila.at(-1).v)) {
				this.descartar();
			}
			else {
				this.visitar();
			}
		}
		const faltan = this.vertices.filter(v => !this.visitado(v.id));
		this.contarPaso(claveFinal(this, faltan), { origen: inicio, faltan: enumerar(nombres(faltan)) }, { descartado: faltan });
	}

	/** Saca el de arriba, lo visita y apila a sus vecinos. */
	visitar() {
		const respuesta = this.preguntarSiguiente();
		const ficha = this.pila.pop();
		const actual = this.vertice(ficha.v);
		this.orden.push(ficha);
		if (ficha.por) {
			this.arbol.push(this.aristaEntre(ficha.por, ficha.v).id);
		}
		this.contar('visitas');
		this.contarPaso('pila.visita', { actual }, { activo: [actual, enOrden(ficha.v)] }, { respuesta });
		this.apilarVecinos(actual);
	}

	apilarVecinos(actual) {
		const vecinos = this.vecinos(actual.id);
		this.contar('aristas', vecinos.length);
		const sinVisitar = vecinos.map(n => n.vertice.id).filter(v => !this.visitado(v));
		if (sinVisitar.length === 0) {
			this.contarPaso(this.pila.length > 0 ? 'pila.nada' : 'pila.nadaMas', { actual }, { activo: [actual] });
			return;
		}
		if (this.alReves) {
			sinVisitar.reverse();
		}
		const repetidos = sinVisitar.filter(v => this.pila.some(p => p.v === v));
		const apilados = sinVisitar.map(v => ({ id: this.id('p'), v, por: actual.id }));
		this.pila.push(...apilados);
		this.contar('apilados', apilados.length);
		this.contarPaso(repetidos.length ? 'pila.otraVez' : 'pila.apila', { actual, apilados: enumerar(sinVisitar), cuantos: repetidos.length, repetidos: enumerar(repetidos) }, { activo: [actual], nuevo: apilados });
	}

	/** Los de arriba que ya se visitaron. Si hay varios seguidos, sobran todos. */
	descartar() {
		const primero = this.pila.findLastIndex(p => !this.visitado(p.v)) + 1;
		const sobran = this.pila.slice(primero);
		const varios = sobran.length > 1;
		// De arriba abajo y sin repetir letras: en un grafo muy tupido sobran decenas.
		const letras = [...new Set(sobran.map(p => p.v).reverse())];
		this.contarPaso(varios ? 'pila.sobran' : 'pila.sobra', { cuantos: sobran.length, sobran: enumerar(letras) }, { borrar: sobran }, varios ? {} : { respuesta: 1 });
		this.pila.length = primero;
	}

	/** El de arriba, el de abajo o uno de en medio: solo si son vértices distintos. */
	preguntarSiguiente() {
		const cima = this.pila.at(-1).v;
		const otros = [...new Set(this.pila.map(p => p.v))].filter(v => v !== cima && !this.visitado(v)).slice(0, 2);
		const opciones = [cima, ...otros].sort();
		return otros.length > 0 ? { correcta: opciones.indexOf(cima), opciones } : undefined;
	}

	visitado(id) {
		return this.orden.some(p => p.v === id);
	}

	/** Un paso con lo ya visitado, los que esperan y el árbol, más las marcas propias. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const esperan = this.pila.map(p => p.v).filter(v => !this.visitado(v));
		this.paso(clave, datos, { visitado: this.orden.map(p => p.v), frontera: esperan, solucion: this.arbol, ...marcas }, extra);
	}

	describir() {
		if (this.orden.length + this.pila.length === 0) {
			return super.describir();
		}
		return `Recorrido con una pila. Visitados: ${this.orden.map(p => p.v).join(', ') || 'ninguno'}. En la pila, de arriba abajo: ${this.pila.map(p => p.v).reverse().join(', ') || 'nada'}.`;
	}
}

export const enOrden = v => `orden.${v}`;
