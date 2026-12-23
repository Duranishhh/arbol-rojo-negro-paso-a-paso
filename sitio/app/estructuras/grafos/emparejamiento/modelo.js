import { GrafoEditable } from '../../_comun/grafo.js';
import { CASOS } from './casos.js';
import { enumerar as enFrase } from '../../../nucleo/textos.js';

export const MAX_POR_LADO = 6;

/**
 * Personas a un lado, tareas al otro y una arista por cada cosa que alguien sabe
 * hacer. Se busca el mayor número de parejas sin repetir a nadie. La clase tiene lo
 * común; cada variante decide cómo busca los caminos que dejan sitio a uno más.
 */
export class Emparejamiento extends GrafoEditable {
	crear({ ejemplo = 'equipo' } = {}) {
		const { sabe, tareas } = CASOS[ejemplo];
		this.dirigido = false;
		this.vertices = [
			...Object.keys(sabe).map(id => ({ id, v: id, lado: 'persona' })),
			...Array.from({ length: tareas }, (_, i) => ({ id: String(i + 1), v: String(i + 1), lado: 'tarea' }))
		];
		this.aristas = Object.entries(sabe).flatMap(([de, lista]) => [...lista].map(a => ({ id: `${de}>${a}`, de, a, peso: 1 })));
		this.limpiar();
	}

	limpiar() {
		// Con quién está cada uno, mirado desde los dos lados: { A: '1', 1: 'A' }.
		this.pareja = {};
		this.olvidarBusqueda();
	}

	olvidarBusqueda() {
		// Persona, tarea, persona, tarea... El primero está libre.
		this.camino = [];
		// Si ya se le ha dado la vuelta al camino que se ve.
		this.volteado = false;
	}

	// ---- Editar ---------------------------------------------------------------

	conectar({ de, a }) {
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (v && w && v !== w && v.lado === w.lado) {
			this.limpiar();
			this.paso(v.lado === 'persona' ? 'mismoLado.personas' : 'mismoLado.tareas', { v, w }, { activo: [v, w] });
			return;
		}
		const alReves = v?.lado === 'tarea';
		super.conectar({ de: alReves ? a : de, a: alReves ? de : a });
	}

	agregarVertice({ lado }) {
		this.limpiar();
		const suyos = this.vertices.filter(v => v.lado === lado);
		if (suyos.length >= MAX_POR_LADO) {
			this.paso('lleno', { maximo: MAX_POR_LADO, que: lado === 'persona' ? 'personas' : 'tareas' });
			return;
		}
		const id = [...(lado === 'persona' ? 'ABCDEFG' : '1234567')].find(nombre => !this.vertice(nombre));
		const nuevo = { id, v: id, lado };
		this.vertices.push(nuevo);
		this.vertices.sort((p, q) => (p.id < q.id ? -1 : 1));
		this.paso(lado === 'persona' ? 'nueva.persona' : 'nueva.tarea', { nuevo }, { nuevo: [nuevo] });
	}

	// ---- Darle la vuelta a un camino --------------------------------------------

	/** Lo suelto pasa a ser pareja y las parejas se sueltan: sale una más. */
	voltear() {
		const pregunta = this.preguntarNuevaTarea();
		const antes = this.cuantas();
		for (let i = 0; i < this.camino.length; i += 2) {
			this.casar(this.camino[i], this.camino[i + 1]);
		}
		this.volteado = true;
		this.contar('caminos');
		this.contarPaso('voltear', { camino: escribirCamino(this.camino), antes, ahora: this.cuantas(), parejas: this.camino.length / 2 - 1, ...pregunta.datos }, {}, pregunta.extra);
	}

	casar(persona, tarea) {
		this.pareja[persona] = tarea;
		this.pareja[tarea] = persona;
	}

	/** Se pregunta por el primero al que le toca cambiar. */
	preguntarNuevaTarea() {
		const [, , quien, nueva] = this.camino;
		const tareas = this.camino.filter((_, i) => i % 2 === 1).slice(0, 4).sort();
		return {
			datos: { quien: this.vertice(quien), ...Object.fromEntries(tareas.map((t, i) => [`opcion${i}`, this.vertice(t)])) },
			extra: { respuesta: { correcta: tareas.indexOf(nueva), opciones: tareas.map((_, i) => `{opcion${i}}`) } }
		};
	}

	// ---- El final ---------------------------------------------------------------

	terminar() {
		this.olvidarBusqueda();
		const cuantas = this.cuantas();
		if (cuantas === 0) {
			this.contarPaso('fin.nada', {});
			return;
		}
		const libres = this.libres();
		if (libres.length === 0) {
			this.contarPaso('fin.todos', { cuantas });
			return;
		}
		this.contarPaso('fin', { cuantas, libres: enumerar(libres) });
		const cubren = this.cobertura();
		this.contarPaso('cobertura', { cuantas, cubren: enumerar(cubren) }, { encontrado: cubren });
	}

	/**
	 * Vértices que tocan todas las aristas, tantos como parejas (teorema de König):
	 * las personas a las que no se llega desde nadie libre y las tareas a las que sí.
	 */
	cobertura() {
		const alcanzados = new Set(this.libres());
		for (const v of alcanzados) {
			// Un conjunto se puede ampliar mientras se recorre: los nuevos también pasan.
			this.tareasDe(v).filter(t => this.pareja[v] !== t).forEach(t => alcanzados.add(t).add(this.pareja[t]));
		}
		return [...this.personas().filter(v => !alcanzados.has(v)), ...this.tareas().filter(v => alcanzados.has(v))];
	}

	// ---- Consultas ----------------------------------------------------------------

	personas() {
		return this.vertices.filter(v => v.lado === 'persona').map(v => v.id);
	}

	tareas() {
		return this.vertices.filter(v => v.lado === 'tarea').map(v => v.id);
	}

	/** Las que sabe hacer una persona, en orden. */
	tareasDe(persona) {
		return this.aristas.filter(e => e.de === persona).map(e => e.a).sort();
	}

	libres() {
		return this.personas().filter(v => !this.pareja[v]);
	}

	cuantas() {
		return this.personas().length - this.libres().length;
	}

	esPareja({ de, a }) {
		return this.pareja[de] === a;
	}

	/** Un paso con las parejas y el camino a la vista, más las marcas propias del momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const parejas = this.aristas.filter(e => this.esPareja(e));
		this.paso(clave, datos, { activo: [...this.camino, ...aristasDe(this.camino)], solucion: parejas, ...marcas }, extra);
	}

	describir() {
		const lista = ids => ids.join(', ') || 'ninguna';
		if (this.vertices.length === 0) {
			return 'No hay personas ni tareas.';
		}
		const parejas = this.personas().filter(v => this.pareja[v]).map(v => escribirCamino([v, this.pareja[v]]));
		const saben = this.personas().map(v => `${v} sabe hacer ${lista(this.tareasDe(v))}`);
		return `${saben.join('; ') || 'No hay personas'}. Tareas: ${lista(this.tareas())}. Parejas: ${lista(parejas)}.`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** «C–1–A–2» */
export const escribirCamino = vertices => vertices.join('–');

/** «A, B y C» */
export const enumerar = vertices => enFrase([...vertices].sort());

/** Los identificadores de las aristas que recorre un camino. */
export function aristasDe(camino) {
	return camino.slice(1).map((v, i) => (i % 2 === 0 ? `${camino[i]}>${v}` : `${v}>${camino[i]}`));
}
