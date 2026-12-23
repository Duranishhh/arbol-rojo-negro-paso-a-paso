import { GrafoEditable } from '../../_comun/grafo.js';
import { enumerar } from '../../../nucleo/textos.js';
import { SIN_FLECHAS, CON_FLECHAS } from './grafos.js';

const CIERRA = 0;
const NO_CIERRA = 1;

/**
 * Un recorrido en profundidad que se detiene en cuanto una arista cierra un ciclo.
 * Cada variante decide qué significa llegar a un vértice que ya se había visto.
 */
class BuscadorDeCiclos extends GrafoEditable {
	/** Se guardan nombres de vértices y de aristas, no los objetos. */
	limpiar() {
		// Los que están en curso, desde la salida: { v, por }. por es su arista de llegada.
		this.camino = [];
		this.terminados = [];
		this.miradas = [];
		// Cuántas veces hubo que empezar: en un grafo no dirigido, una por parte.
		this.salidas = 0;
		// La arista que cierra el ciclo y, ya reconstruido, { vertices, aristas }.
		this.cierre = null;
		this.ciclo = null;
		this.acabado = false;
	}

	// ---- La búsqueda ----------------------------------------------------------

	buscar() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.acabado = true;
			this.paso('vacio');
			return;
		}
		for (const v of this.vertices) {
			if (this.sinVer(v.id) && this.empezar(v)) {
				this.acabado = true;
				return;
			}
		}
		this.acabado = true;
		this.contarPaso(this.clave('fin'), { vertices: this.vertices.length, partes: this.salidas, aristas: this.aristas.length });
	}

	/** Devuelve si ha aparecido un ciclo. */
	empezar(v) {
		const quedan = this.vertices.length - this.terminados.length;
		this.salidas++;
		this.entrar(v, null);
		this.contarPaso(this.salidas === 1 ? this.clave('inicio') : 'otro', { v, quedan });
		if (this.explorar(v)) {
			return true;
		}
		this.terminar();
		this.contarPaso('ultimo', { actual: v });
		return false;
	}

	explorar(v) {
		for (const { vertice: vecino, arista } of this.vecinos(v.id)) {
			this.contar('aristas');
			this.miradas.push(arista.id);
			const hayCiclo = this.sinVer(vecino.id) ? this.avanzar(v, vecino, arista) : this.yaVisto(v, vecino, arista);
			if (hayCiclo) {
				return true;
			}
		}
		return false;
	}

	avanzar(v, vecino, arista) {
		this.entrar(vecino, arista.id);
		this.contarPaso(this.clave('avanza'), { actual: v, vecino, arista: this.nombrar(arista, v) });
		if (this.explorar(vecino)) {
			return true;
		}
		this.terminar();
		this.contarPaso(this.clave('vuelve'), { actual: vecino, padre: v });
		return false;
	}

	entrar(v, por) {
		this.camino.push({ v: v.id, por });
		this.contar('visitas');
	}

	terminar() {
		this.terminados.push(this.camino.pop().v);
	}

	// ---- El ciclo -------------------------------------------------------------

	/** La arista vuelve a un vértice del camino: el ciclo es el camino desde él. */
	cerrar(v, vecino, arista, clave = this.clave('cierra')) {
		this.cierre = arista.id;
		if (v === vecino) {
			this.reconstruir(vecino);
			this.contarPaso('ciclo.bucle', { v });
			return true;
		}
		this.contarPaso(clave, { actual: v, vecino, arista: this.nombrar(arista, v) }, { error: [arista.id] }, { respuesta: clave === 'aristas.cierraPareja' ? undefined : CIERRA });
		const antes = this.reconstruir(vecino);
		this.contarPaso(antes.length > 0 ? 'ciclo.conCola' : 'ciclo.entero', {
			principio: vecino, final: v, ciclo: this.escribirCiclo(), antes: enumerar(antes), cuantos: antes.length
		});
		return true;
	}

	/** Devuelve los del camino que quedan fuera del ciclo. */
	reconstruir(principio) {
		const desde = this.camino.findIndex(c => c.v === principio.id);
		const dentro = this.camino.slice(desde);
		this.ciclo = { vertices: dentro.map(c => c.v), aristas: [...dentro.slice(1).map(c => c.por), this.cierre] };
		return this.camino.slice(0, desde).map(c => c.v);
	}

	escribirCiclo() {
		const { vertices } = this.ciclo;
		return { texto: [...vertices, vertices[0]].join(this.dirigido ? ' → ' : ' – ') };
	}

	// ---- Consultas ------------------------------------------------------------

	enCurso(id) {
		return this.camino.some(c => c.v === id);
	}

	sinVer(id) {
		return !this.enCurso(id) && !this.terminados.includes(id);
	}

	/** Otra arista entre los mismos dos vértices: preguntar por una sería ambiguo. */
	hayParalela({ id, de, a }) {
		return this.aristas.some(e => e.id !== id && e.de === a && e.a === de);
	}

	/** Cómo se lee una arista: sin flechas, desde el vértice en el que estamos. */
	nombrar(arista, desde) {
		const hasta = arista.de === desde.id ? arista.a : arista.de;
		return { texto: desde.id + (this.dirigido ? '→' : '–') + hasta, id: arista.id };
	}

	clave(nombre) {
		return `${this.dirigido ? 'flechas' : 'aristas'}.${nombre}`;
	}

	/** Un paso con el estado de cada vértice y cada arista, salvo lo que se señale aparte. */
	contarPaso(clave, datos, senaladas = {}, extra = {}) {
		const marcas = { ...senaladas };
		const puestas = new Set(Object.values(senaladas).flat());
		const marcar = (estado, ids) => {
			marcas[estado] = ids.filter(id => id && !puestas.has(id));
			marcas[estado].forEach(id => puestas.add(id));
		};
		if (this.ciclo) {
			marcar('solucion', [...this.ciclo.vertices, ...this.ciclo.aristas]);
		}
		marcar('activo', [this.camino.at(-1)?.v]);
		marcar('frontera', this.camino.flatMap(c => [c.v, c.por]));
		marcar('visitado', [...this.terminados, ...this.miradas]);
		this.paso(clave, datos, marcas, extra);
	}

	describir() {
		if (this.ciclo) {
			return `Hay un ciclo: ${this.escribirCiclo().texto}. ${super.describir()}`;
		}
		return this.acabado ? `No hay ciclos. ${super.describir()}` : super.describir();
	}

	// ---- Editar ---------------------------------------------------------------

	/** Aquí los bucles y las aristas repetidas sí importan: son los ciclos más cortos. */
	conectar({ de, a }) {
		this.limpiar();
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		const entreEllos = this.aristas.filter(e => (e.de === de && e.a === a) || (!this.dirigido && e.de === a && e.a === de));
		const caben = this.dirigido || de === a ? 1 : 2;
		const datos = { de: v, a: w };
		if (entreEllos.length === caben) {
			this.paso(de === a ? 'bucle.ya' : this.clave('ya'), datos, { activo: [v, w, ...entreEllos] });
			return;
		}
		// La segunda arista entre dos vértices se guarda del revés: así su nombre es otro.
		const delReves = entreEllos.some(e => e.de === de);
		const arista = delReves ? { id: `${a}>${de}`, de: a, a: de } : { id: `${de}>${a}`, de, a };
		this.aristas.push(arista);
		const clave = de === a ? 'bucle.nuevo' : this.clave(entreEllos.length > 0 ? 'segunda' : 'nueva');
		this.paso(clave, datos, { nuevo: [arista], activo: [v, w] });
	}
}

/** Sin flechas: todo lo ya visto cierra un ciclo, menos la arista de llegada. */
export class NoDirigido extends BuscadorDeCiclos {
	static ejemplos = SIN_FLECHAS;

	limpiar() {
		super.limpiar();
		this.llegadaExplicada = false;
	}

	yaVisto(v, vecino, arista) {
		if (arista.id !== this.camino.at(-1).por) {
			// Si se vuelve al anterior del camino, se había llegado por la otra arista de la pareja.
			const pareja = this.camino.at(-2)?.v === vecino.id;
			return this.cerrar(v, vecino, arista, pareja ? 'aristas.cierraPareja' : undefined);
		}
		// Pasa una vez por vértice: se cuenta la primera y las demás se dan por sabidas.
		if (!this.llegadaExplicada) {
			this.llegadaExplicada = true;
			this.contarPaso('aristas.llegada', { actual: v, vecino, arista: this.nombrar(arista, v) }, { comparando: [arista.id] }, { respuesta: this.hayParalela(arista) ? undefined : NO_CIERRA });
		}
		return false;
	}
}

/** Con flechas: solo cierra un ciclo la que vuelve a un vértice en curso. */
export class Dirigido extends BuscadorDeCiclos {
	static ejemplos = CON_FLECHAS;

	crear(parametros) {
		super.crear({ ...parametros, dirigido: true });
	}

	yaVisto(v, vecino, arista) {
		if (this.enCurso(vecino.id)) {
			return this.cerrar(v, vecino, arista);
		}
		this.contarPaso('flechas.terminado', { actual: v, vecino, arista: this.nombrar(arista, v) }, { comparando: [arista.id] }, { respuesta: NO_CIERRA });
		return false;
	}
}
