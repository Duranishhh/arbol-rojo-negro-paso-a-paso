import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/**
 * El recorrido tal como se define: una tarea que se llama a sí misma con cada
 * vecino nuevo. La pila de llamadas se lleva aparte para poder verla.
 */
export class Recursivo extends GrafoEditable {
	static ejemplos = GRAFOS;

	/** Todo lo que sigue guarda nombres de vértices, no los vértices. */
	limpiar() {
		this.reloj = 0;
		this.entrada = {};
		this.salida = {};
		// Los vértices por orden de entrada y por orden de salida.
		this.entran = [];
		this.salen = [];
		// Las aristas por las que se entró en cada vértice.
		this.arbol = [];
		// Los que siguen abiertos: { v, vecinos, mirados }. El último es la cima.
		this.pila = [];
		this.masAlta = 0;
	}

	// ---- Operaciones ----------------------------------------------------------

	/** Solo lo que se alcanza desde un vértice. */
	recorrer({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.empezar(inicio, 'inicio');
		const faltan = this.nuevos();
		this.contarPaso(claveFinal(this, faltan), { origen: inicio, faltan: enumerar(nombres(faltan)) }, { descartado: faltan });
	}

	/** Todo el grafo: mientras quede alguien nuevo, se empieza otra vez desde él. */
	recorrerTodo() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		let arboles = 0;
		for (const v of this.vertices) {
			if (!this.entro(v)) {
				arboles++;
				this.empezar(v, arboles === 1 ? 'inicio' : 'otro');
			}
		}
		this.contarPaso(arboles === 1 ? claveFinal(this, []) : 'fin.bosque', { origen: this.vertices[0], arboles });
	}

	// ---- El recorrido ---------------------------------------------------------

	empezar(v, clave) {
		const antes = this.entran.at(-1);
		this.entrar(v);
		this.contarPaso(clave, { v, momento: this.reloj }, {}, clave === 'otro' ? { respuesta: { correcta: 1, opciones: [`Seguir desde ${antes}`, `Empezar otra vez desde ${v.id}`, 'Terminar'] } } : {});
		this.visitar(v);
		this.salir(v);
		this.contarPaso('sale.ultimo', { actual: v, momento: this.reloj });
	}

	visitar(v) {
		const marco = this.pila.at(-1);
		let conocidos = [];
		for (const { vertice: vecino, arista } of this.vecinos(v.id)) {
			this.contar('aristas');
			if (this.entro(vecino)) {
				marco.mirados++;
				conocidos.push({ vecino, arista });
				continue;
			}
			this.saltar(v, conocidos);
			conocidos = [];
			const respuesta = this.preguntarEntrada(vecino);
			marco.mirados++;
			this.arbol.push(arista.id);
			this.entrar(vecino);
			this.contarPaso('baja', { actual: v, vecino, momento: this.reloj }, { nuevo: [arista] }, { respuesta });
			// La llamada a sí misma: mientras dura, v espera en la pila.
			this.visitar(vecino);
			this.volver(vecino, v);
		}
		this.saltar(v, conocidos);
	}

	entrar(v) {
		this.reloj++;
		this.entrada[v.id] = this.reloj;
		this.entran.push(v.id);
		this.pila.push({ v: v.id, vecinos: this.vecinos(v.id).map(n => n.vertice.id), mirados: 0 });
		this.masAlta = Math.max(this.masAlta, this.pila.length);
		this.contar('visitas');
	}

	salir(v) {
		this.reloj++;
		this.salida[v.id] = this.reloj;
		this.salen.push(v.id);
		this.pila.pop();
	}

	/** Se acaba la llamada de un vértice y continúa la de quien nos trajo a él. */
	volver(v, padre) {
		const respuesta = this.preguntarVuelta(v, padre);
		this.salir(v);
		this.contarPaso('sale', { actual: v, padre, momento: this.reloj }, {}, { respuesta });
	}

	/** Los vecinos seguidos en los que ya se había entrado se cuentan de una vez. */
	saltar(v, conocidos) {
		if (conocidos.length > 0) {
			this.contarPaso('conocidos', { actual: v, vistos: enumerar(nombres(conocidos.map(c => c.vecino))) }, {
				descartado: conocidos.map(c => c.arista.id).filter(id => !this.arbol.includes(id)),
				comparando: conocidos.map(c => enMarco(v.id, c.vecino.id))
			});
		}
	}

	// ---- Predecir -------------------------------------------------------------

	/** Entre todos los nuevos que ya se ven desde la pila, ¿en cuál se entra? */
	preguntarEntrada(vecino) {
		const alAlcance = this.nuevos().filter(v => this.pila.some(m => m.vecinos.includes(v.id))).map(v => v.id);
		if (alAlcance.length < 2) {
			return undefined;
		}
		const opciones = alAlcance.filter(id => id !== vecino.id).slice(-2).concat(vecino.id).sort();
		return { correcta: opciones.indexOf(vecino.id), opciones };
	}

	/** Solo al tocar fondo: preguntar en cada escalón de la vuelta cansa. */
	preguntarVuelta(v, padre) {
		if (this.entran.at(-1) !== v.id) {
			return undefined;
		}
		const primero = this.pila[0].v;
		const nuevo = this.nuevos()[0];
		const correcta = `Volver a ${padre.id}`;
		const opciones = [correcta, primero !== padre.id && `Volver a ${primero}`, nuevo ? `Saltar a ${nuevo.id}` : 'Terminar aquí'].filter(Boolean).sort();
		return { correcta: opciones.indexOf(correcta), opciones };
	}

	// ---- Consultas ------------------------------------------------------------

	entro(v) {
		return v.id in this.entrada;
	}

	/** Se ha entrado en él y todavía no se ha salido. */
	abierto(v) {
		return this.entro(v) && !(v.id in this.salida);
	}

	/** Aquellos en los que todavía no se ha entrado. */
	nuevos() {
		return this.vertices.filter(v => !this.entro(v));
	}

	/** Un paso con lo que siempre se señala, más las marcas propias del momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const abiertos = this.pila.map(m => m.v);
		const cima = abiertos.pop();
		this.paso(clave, datos, { visitado: this.salen, frontera: abiertos, activo: cima ? [cima, enPila(cima)] : [], solucion: this.arbol, ...marcas }, extra);
	}

	describir() {
		if (this.entran.length === 0) {
			return super.describir();
		}
		const tiempos = this.entran.map(v => `${v} de ${this.entrada[v]} a ${this.salida[v] ?? 'aún abierto'}`);
		return `Recorrido en profundidad, por orden de entrada: ${tiempos.join('; ')}. Orden de salida: ${this.salen.join(', ') || 'nadie todavía'}.`;
	}
}

/** Cómo acaba un recorrido desde un solo vértice. Con uno suelto no hay árbol del que hablar. */
export const claveFinal = (m, faltan) => (faltan.length > 0 ? 'fin.faltan' : m.vertices.length === 1 ? 'fin.solo' : 'fin.todos');

// ---- Nombres --------------------------------------------------------------------

export const nombres = vertices => vertices.map(v => v.id);

/** La letra de un vértice en la pila. Al salir, viaja a la lista de salidas. */
export const enPila = v => `pila.${v}`;
/** Un vecino, en la lista del marco de otro. */
export const enMarco = (v, vecino) => `marco.${v}.${vecino}`;
