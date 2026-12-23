import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** El color de cada grupo de dos o más, por orden. Quien está solo se queda sin color. */
const TONOS = ['a', 'd', 'b', 'c', 'rojo', 'negro'];
const SOLO = 'vacio';

/**
 * Lo que comparten las tres variantes: los grupos, el resumen que queda al
 * juntar cada uno en un punto y la pregunta de si dos vértices van juntos.
 */
export class ConGrupos extends GrafoEditable {
	static ejemplos = GRAFOS;

	crear({ ejemplo = 'cuatro' } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	/** Todo lo que sigue guarda nombres de vértices, no los vértices. */
	limpiar() {
		// { id, miembros, tono }, en el orden en que se forman.
		this.grupos = [];
		// Los que el recorrido tiene a medias. El último es donde estamos.
		this.abiertos = [];
		// La arista por la que se llegó a cada uno.
		this.llegada = {};
		this.pila = [];
		this.girado = false;
		// Si ya se ven las flechas entre grupos.
		this.resumido = false;
	}

	/** Un recorrido entero: desde el origen y, mientras quede alguien, desde el primero que falte. */
	recorrerTodo(origen, nuevo, recorrer) {
		for (const v of [this.vertice(origen), ...this.vertices]) {
			if (nuevo(v.id)) {
				recorrer(v);
			}
		}
	}

	/** Comprueba que se puede empezar. Si no, ya ha contado por qué. */
	preparar(origen) {
		this.limpiar();
		if (!this.vertice(origen)) {
			this.paso('grafo.noEsta', { vertice: origen });
			return false;
		}
		return true;
	}

	agrupar(miembros) {
		const deVarios = this.grupos.filter(g => g.miembros.length > 1).length;
		const grupo = { id: `grupo.${miembros[0]}`, miembros: [...miembros].sort(), tono: miembros.length > 1 ? TONOS[deVarios % TONOS.length] : SOLO };
		this.grupos.push(grupo);
		return grupo;
	}

	/** claveResumen: hacia dónde van las flechas entre grupos, según el algoritmo. */
	terminar(claveResumen) {
		if (this.grupos.length === 1) {
			this.paso(this.vertices.length === 1 ? 'fin.unico' : 'fin.uno', { v: this.vertices[0] });
			return;
		}
		this.paso(this.claveDeFin(), { n: this.grupos.length });
		this.resumido = true;
		const puentes = this.puentes();
		this.paso(puentes.length > 0 ? claveResumen : 'resumen.nada', { n: puentes.length }, { activo: puentes });
	}

	/** Quien va solo no lleva color: la frase solo lo dice si hay alguno. */
	claveDeFin() {
		const solos = this.grupos.filter(g => g.miembros.length === 1).length;
		if (solos === this.grupos.length) {
			return 'fin.solos';
		}
		return solos > 0 ? 'fin.varios' : 'fin.colores';
	}

	/** Las flechas entre grupos distintos, contadas una vez por pareja. */
	puentes() {
		const vistos = new Map();
		for (const e of this.aristas) {
			const [de, a] = [this.grupoDe(e.de), this.grupoDe(e.a)];
			if (de && a && de !== a) {
				vistos.set(`${de.id}>${a.id}`, { id: `${de.id}>${a.id}`, de: de.id, a: a.id });
			}
		}
		return [...vistos.values()];
	}

	// ---- ¿Van juntos? ---------------------------------------------------------

	idaYVuelta({ de, a }) {
		// Con los colores de una búsqueda anterior ya se vería la respuesta.
		this.limpiar();
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (v === w) {
			this.paso('pareja.misma', { de: v }, { activo: [v] });
			return;
		}
		const [ida, vuelta] = [this.caminoEntre(de, a), this.caminoEntre(a, de)];
		if (!ida) {
			this.paso('pareja.sinIda', { de: v, a: w }, { activo: [v, w] });
			return;
		}
		this.paso('pareja.ida', { de: v, a: w, camino: escribirCamino(ida) }, { activo: [v, w], solucion: ida });
		this.paso(vuelta ? 'pareja.vuelta' : 'pareja.sinVuelta', { de: v, a: w, camino: vuelta ? escribirCamino(vuelta) : '' },
			{ activo: [v, w], solucion: ida, comparando: vuelta ?? [] }, { respuesta: vuelta ? 0 : 1 });
	}

	/** El camino con menos flechas, como lista de aristas, o null si no hay. */
	caminoEntre(de, a) {
		const caminos = [[]];
		const vistos = new Set([de]);
		for (const camino of caminos) {
			const v = camino.at(-1)?.a ?? de;
			if (v === a) {
				return camino;
			}
			for (const { vertice, arista } of this.vecinos(v)) {
				if (!vistos.has(vertice.id)) {
					vistos.add(vertice.id);
					caminos.push([...camino, arista]);
				}
			}
		}
		return null;
	}

	// ---- Consultas ------------------------------------------------------------

	grupoDe(v) {
		return this.grupos.find(g => g.miembros.includes(v));
	}

	/** Todos a los que se llega desde un vértice, él incluido. */
	alcanzables(v) {
		const vistos = new Set([v]);
		for (const u of vistos) {
			this.aristas.filter(e => e.de === u).forEach(e => vistos.add(e.a));
		}
		return vistos;
	}

	/** Las aristas del recorrido que llevan hasta donde estamos. */
	caminoAbierto() {
		return this.abiertos.slice(1).map(v => this.llegada[v]);
	}

	describir() {
		if (this.grupos.length === 0) {
			return super.describir();
		}
		const sueltos = this.vertices.filter(v => !this.grupoDe(v.id)).map(v => v.id);
		return `Grupos: ${this.grupos.map(g => enumerar(g.miembros)).join('; ')}.${sueltos.length > 0 ? ` Sin grupo todavía: ${enumerar(sueltos)}.` : ''}`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** La letra de un vértice fuera del grafo: entre los que están a medias y en la pila. */
export const aMedias = v => `medias.${v}`;
export const enPila = v => `pila.${v}`;

const escribirCamino = aristas => [aristas[0].de, ...aristas.map(e => e.a)].join(' → ');
