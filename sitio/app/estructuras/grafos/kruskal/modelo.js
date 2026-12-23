import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Bastan seis: en doce vértices no caben más grupos de dos o más. */
const TONOS = ['a', 'd', 'b', 'c', 'rojo', 'negro'];
/** El de quien aún está solo. No es «normal» para que ningún estado cambie su relleno. */
const SIN_COLOR = 'vacio';

/** Kruskal: las aristas de menor a mayor peso, saltándose las que cierran un ciclo. */
export class Kruskal extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo } = {}) {
		super.crear({ ejemplo, dirigido: false });
	}

	limpiar() {
		// Todo lo que sigue son identificadores de aristas.
		this.lista = [];
		this.elegidas = [];
		this.descartadas = [];
		// Los conjuntos disjuntos: { miembros, tono }.
		this.grupos = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	construir() {
		this.unirHasta(1);
	}

	/** Lo mismo, pero deteniéndose antes: quedan juntos los que están más cerca. */
	agrupar({ grupos }) {
		if (grupos >= this.vertices.length && this.vertices.length > 1) {
			this.limpiar();
			this.paso('nada.demasiados', { grupos, vertices: this.vertices.length });
			return;
		}
		this.unirHasta(grupos);
	}

	// ---- Las partes del algoritmo ---------------------------------------------

	unirHasta(objetivo) {
		this.limpiar();
		if (this.vertices.length < 2 || this.aristas.length === 0) {
			this.paso(this.vertices.length === 0 ? 'nada.vacio' : this.vertices.length === 1 ? 'nada.unSolo' : 'nada.sinAristas');
			return;
		}
		this.apuntarAristas(objetivo);
		this.ordenarAristas();
		this.separarVertices();
		for (const id of this.lista) {
			if (this.grupos.length <= objetivo) {
				break;
			}
			this.mirar(this.arista(id));
		}
		this.terminar(objetivo);
	}

	apuntarAristas(objetivo) {
		this.lista = this.aristas.map(e => e.id);
		this.paso(objetivo > 1 ? 'lista.agrupa' : 'lista.apunta', { cuantas: this.lista.length, grupos: objetivo });
	}

	ordenarAristas() {
		const antes = this.lista.join();
		// En los empates conservan el orden que tenían.
		this.lista = [...this.aristas].sort((e, f) => e.peso - f.peso).map(e => e.id);
		this.paso(this.lista.join() === antes ? 'lista.yaEstaba' : 'lista.ordena');
	}

	separarVertices() {
		this.grupos = this.vertices.map(v => ({ miembros: [v.id], tono: SIN_COLOR }));
		this.paso('grupos.inicio', { cuantos: this.grupos.length });
	}

	mirar(arista) {
		const [de, a] = [arista.de, arista.a].sort().map(v => this.vertice(v));
		const datos = { arista: nombrar(arista), de, a, peso: arista.peso };
		this.contar('aristas');
		this.contarPaso('mira', datos, { activo: [arista, fila(arista)], comparando: [de, a, enGrupo(de), enGrupo(a)] });

		const suyo = this.grupoDe(de);
		const otro = this.grupoDe(a);
		if (suyo === otro) {
			const camino = this.caminoElegido(de.id, a.id);
			this.descartadas.push(arista.id);
			this.contarPaso('descarta', { ...datos, medio: enumerar(camino.slice(1, -1)) }, { comparando: this.aristasDe(camino), error: [arista, fila(arista)] }, { respuesta: 1 });
			return;
		}
		this.elegidas.push(arista.id);
		const junto = this.juntar(suyo, otro);
		this.contar('elegidas');
		this.contar('peso', arista.peso);
		this.contarPaso('elige', { ...datos, miembros: enumerar(junto.miembros) }, { nuevo: [arista, fila(arista)] }, { respuesta: 0 });
	}

	/** Los del grupo pequeño toman el color del grande. */
	juntar(p, q) {
		const [grande, pequeno] = p.miembros.length >= q.miembros.length ? [p, q] : [q, p];
		grande.miembros = [...grande.miembros, ...pequeno.miembros].sort();
		if (grande.tono === SIN_COLOR) {
			grande.tono = TONOS.find(t => this.grupos.every(g => g.tono !== t));
		}
		this.grupos = this.grupos.filter(g => g !== pequeno).sort((g, h) => (g.miembros[0] < h.miembros[0] ? -1 : 1));
		return grande;
	}

	terminar(objetivo) {
		const datos = { grupos: this.grupos.length, vertices: this.vertices.length, elegidas: this.elegidas.length, peso: this.pesoTotal(), quedan: this.sinMirar().length };
		if (this.grupos.length > objetivo) {
			this.contarPaso('fin.partes', datos);
		}
		else if (objetivo > 1) {
			this.contarPaso('fin.grupos', datos);
		}
		else if (datos.quedan > 0) {
			this.contarPaso('fin.sobran', datos, {}, { respuesta: 0 });
		}
		else {
			this.contarPaso('fin.justas', datos);
		}
	}

	// ---- Consultas ------------------------------------------------------------

	arista(id) {
		return this.aristas.find(e => e.id === id);
	}

	grupoDe(vertice) {
		return this.grupos.find(g => g.miembros.includes(vertice.id));
	}

	pesoTotal() {
		return this.elegidas.reduce((suma, id) => suma + this.arista(id).peso, 0);
	}

	sinMirar() {
		return this.lista.slice(this.elegidas.length + this.descartadas.length);
	}

	/** El camino entre dos vértices usando solo aristas elegidas, o null si no hay. */
	caminoElegido(de, a) {
		const caminos = [[de]];
		for (const camino of caminos) {
			const ultimo = camino.at(-1);
			if (ultimo === a) {
				return camino;
			}
			for (const { vertice, arista } of this.vecinos(ultimo)) {
				if (this.elegidas.includes(arista.id) && !camino.includes(vertice.id)) {
					caminos.push([...camino, vertice.id]);
				}
			}
		}
		return null;
	}

	aristasDe(camino) {
		return camino.slice(1).map((v, i) => this.aristaEntre(camino[i], v));
	}

	/** Un paso con lo ya decidido, más las marcas propias de ese momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const conFila = ids => ids.flatMap(id => [id, fila({ id })]);
		this.paso(clave, datos, { solucion: conFila(this.elegidas), descartado: conFila(this.descartadas), ...marcas }, extra);
	}

	describir() {
		if (this.lista.length === 0) {
			const aristas = this.aristas.map(e => `${nombrar(e).texto}, peso ${e.peso}`);
			return this.vertices.length === 0 ? super.describir() : `Grafo no dirigido: ${aristas.join('; ') || 'sin aristas'}.`;
		}
		const elegidas = this.elegidas.map(id => nombrar(this.arista(id)).texto);
		const grupos = this.grupos.map(g => g.miembros.join(', '));
		return `Aristas elegidas: ${elegidas.join('; ') || 'ninguna'}. Peso total: ${this.pesoTotal()}. Grupos: ${grupos.join('; ') || 'aún no se han hecho'}.`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** Sin sentido: A–C y C–A son la misma, y se escribe en orden alfabético. */
export const nombrar = e => ({ texto: [e.de, e.a].sort().join('–'), id: e.id });
export const fila = e => `fila.${e.id}`;
export const enGrupo = v => `grupo.${v.id}`;
