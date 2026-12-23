// Base de todas las páginas de grafos: el grafo editable, sus ejemplos y cómo se
// dibuja. Cada algoritmo hereda de GrafoEditable y añade su operación.

import { Modelo } from '../../nucleo/modelo.js';
import { elemento, numero } from '../../nucleo/definir.js';

export const MAX_VERTICES = 12;

/**
 * Grafos de ejemplo. vertices: nombre → [x, y]. aristas: [de, a, peso].
 * El mismo dibujo sirve como dirigido o no dirigido.
 */
export const EJEMPLOS = {
	barrio: {
		titulo: 'Siete vértices',
		vertices: { A: [-210, 0], B: [-105, -85], C: [-105, 85], D: [20, -85], E: [20, 85], F: [130, 0], G: [235, 0] },
		aristas: [['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 5], ['C', 'E', 8], ['D', 'E', 3], ['D', 'F', 6], ['E', 'F', 1], ['F', 'G', 2]]
	},
	dosPartes: {
		titulo: 'Dos partes separadas',
		vertices: { A: [-200, -60], B: [-90, -60], C: [-200, 60], D: [-90, 60], E: [70, -60], F: [180, -60], G: [125, 60] },
		aristas: [['A', 'B', 3], ['A', 'C', 1], ['B', 'D', 2], ['C', 'D', 6], ['E', 'F', 4], ['F', 'G', 5], ['E', 'G', 2]]
	},
	arbol: {
		titulo: 'Sin ciclos',
		vertices: { A: [0, -110], B: [-130, -20], C: [130, -20], D: [-195, 80], E: [-65, 80], F: [65, 80], G: [195, 80] },
		aristas: [['A', 'B', 2], ['A', 'C', 3], ['B', 'D', 5], ['B', 'E', 1], ['C', 'F', 4], ['C', 'G', 2]]
	},
	completo: {
		titulo: 'Todos con todos',
		vertices: { A: [0, -120], B: [115, -36], C: [70, 98], D: [-70, 98], E: [-115, -36] },
		aristas: [['A', 'B', 3], ['A', 'C', 7], ['A', 'D', 6], ['A', 'E', 2], ['B', 'C', 4], ['B', 'D', 8], ['B', 'E', 5], ['C', 'D', 1], ['C', 'E', 9], ['D', 'E', 4]]
	},
	tareas: {
		titulo: 'Tareas con requisitos',
		vertices: { A: [-230, -70], B: [-230, 70], C: [-100, 0], D: [20, -80], E: [20, 80], F: [140, 0], G: [250, 0] },
		aristas: [['A', 'C', 3], ['B', 'C', 2], ['C', 'D', 4], ['C', 'E', 1], ['D', 'F', 2], ['E', 'F', 5], ['F', 'G', 1], ['B', 'E', 6]]
	}
};

/**
 * Opciones de cada clase, si las necesita:
 *   static ejemplos = {...}    sus propios grafos, con la forma de EJEMPLOS
 *   static conPeso = true      cuenta el peso al unir y al cambiarlo (con textosPeso)
 */
export class GrafoEditable extends Modelo {
	/** Las subclases que solo admiten un tipo fijan dirigido o ponderado aquí. */
	crear({ ejemplo = 'barrio', dirigido = false } = {}) {
		const { vertices, aristas } = (this.constructor.ejemplos || EJEMPLOS)[ejemplo];
		this.dirigido = dirigido;
		this.vertices = Object.entries(vertices).map(([id, [x, y]]) => ({ id, v: id, x, y }));
		this.aristas = aristas.map(([de, a, peso]) => ({ id: `${de}>${a}`, de, a, peso }));
		this.limpiar();
	}

	/** Borra lo que dejó el último algoritmo. Las subclases lo amplían. */
	limpiar() {}

	vertice(id) {
		return this.vertices.find(v => v.id === id);
	}

	/** Vecinos en orden alfabético: [{ vertice, arista }] */
	vecinos(id) {
		const lista = [];
		for (const e of this.aristas) {
			if (e.de === id) {
				lista.push({ vertice: this.vertice(e.a), arista: e });
			}
			else if (!this.dirigido && e.a === id) {
				lista.push({ vertice: this.vertice(e.de), arista: e });
			}
		}
		return lista.sort((p, q) => (p.vertice.id < q.vertice.id ? -1 : 1));
	}

	aristaEntre(a, b) {
		return this.aristas.find(e => (e.de === a && e.a === b) || (!this.dirigido && e.de === b && e.a === a));
	}

	// ---- Editar ---------------------------------------------------------------
	// El resultado anterior se borra solo si el grafo cambia de verdad.

	agregarVertice() {
		if (this.vertices.length >= MAX_VERTICES) {
			this.paso('grafo.lleno', { maximo: MAX_VERTICES });
			return;
		}
		this.limpiar();
		const usados = new Set(this.vertices.map(v => v.id));
		const id = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(l => !usados.has(l));
		// El hueco más despejado de una retícula alrededor del grafo.
		let mejor = null;
		for (let x = -240; x <= 240; x += 60) {
			for (let y = -120; y <= 120; y += 60) {
				const cerca = Math.min(...this.vertices.map(v => Math.hypot(v.x - x, v.y - y)), 1000);
				const libre = Math.min(...this.aristas.map(e => aLaArista(this.vertice(e.de), this.vertice(e.a), x, y)), 1000);
				const valor = Math.min(cerca, 110) + Math.min(libre, 45) - Math.hypot(x, y) / 50;
				if (!mejor || valor > mejor.valor) {
					mejor = { x, y, valor };
				}
			}
		}
		const nuevo = { id, v: id, x: mejor.x, y: mejor.y };
		this.vertices.push(nuevo);
		this.vertices.sort((p, q) => (p.id < q.id ? -1 : 1));
		this.paso('grafo.vertice', { vertice: nuevo }, { nuevo: [nuevo] });
	}

	quitarVertice({ vertice }) {
		const v = this.vertice(vertice);
		if (!v) {
			this.paso('grafo.noEsta', { vertice });
			return;
		}
		this.limpiar();
		const suyas = this.aristas.filter(e => e.de === vertice || e.a === vertice);
		this.paso('grafo.quitar', { vertice: v, cuantas: suyas.length }, { borrar: [v, ...suyas] });
		this.aristas = this.aristas.filter(e => !suyas.includes(e));
		this.vertices = this.vertices.filter(x => x !== v);
		this.paso('grafo.quitado', { vertice, vertices: this.vertices.length, aristas: this.aristas.length });
	}

	conectar({ de, a, peso = 1 }) {
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (de === a) {
			this.paso('grafo.bucle', { vertice: v }, { activo: [v] });
			return;
		}
		const ya = this.aristaEntre(de, a);
		if (ya) {
			if (this.constructor.conPeso && ya.peso !== peso) {
				this.limpiar();
				const antes = ya.peso;
				ya.peso = peso;
				this.paso('grafo.pesoCambia', { de: v, a: w, antes, peso }, { activo: [v, w, ya] });
				return;
			}
			this.paso('grafo.yaUnidos', { de: v, a: w }, { activo: [v, w, ya] });
			return;
		}
		this.limpiar();
		const arista = { id: `${de}>${a}`, de, a, peso };
		this.aristas.push(arista);
		this.paso(this.constructor.conPeso ? 'grafo.aristaPeso' : 'grafo.arista', { de: v, a: w, peso }, { nuevo: [arista], activo: [v, w] });
	}

	desconectar({ de, a }) {
		const arista = this.vertice(de) && this.vertice(a) && this.aristaEntre(de, a);
		if (!arista) {
			this.paso('grafo.noUnidos', { de, a });
			return;
		}
		this.limpiar();
		this.paso('grafo.cortar', { de: this.vertice(de), a: this.vertice(a) }, { borrar: [arista] });
		this.aristas = this.aristas.filter(e => e !== arista);
		this.paso('grafo.cortada', { aristas: this.aristas.length });
	}

	describir() {
		if (this.vertices.length === 0) {
			return 'Grafo sin vértices.';
		}
		const partes = this.vertices.map(v => `${v.id} con ${this.vecinos(v.id).map(n => n.vertice.id).join(', ') || 'nadie'}`);
		return `Grafo ${this.dirigido ? 'dirigido' : 'no dirigido'}: ${partes.join('; ')}.`;
	}
}

/** Distancia de un punto al segmento que une dos vértices. */
function aLaArista(a, b, x, y) {
	const [dx, dy] = [b.x - a.x, b.y - a.y];
	const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
	return Math.hypot(a.x + t * dx - x, a.y + t * dy - y);
}

// ---- Piezas para index.js -----------------------------------------------------

export const vertice = (nombre, titulo, extra) => elemento(nombre, titulo, m => m.vertices.map(v => [v.id, v.v]), extra);

/** ejemplos: claves de EJEMPLOS, o un diccionario propio (el mismo de static ejemplos). */
export const parametrosGrafo = ({ ejemplos = Object.keys(EJEMPLOS), inicial, dirigido } = {}) => ({
	ejemplo: {
		titulo: 'Grafo',
		opciones: Array.isArray(ejemplos) ? ejemplos.map(id => [id, EJEMPLOS[id].titulo]) : Object.entries(ejemplos).map(([id, e]) => [id, e.titulo]),
		inicial: inicial ?? (Array.isArray(ejemplos) ? ejemplos[0] : Object.keys(ejemplos)[0])
	},
	...(dirigido === undefined ? {} : { dirigido: { titulo: 'Tipo', opciones: [[false, 'No dirigido'], [true, 'Dirigido']], inicial: dirigido } })
});

export const operacionesEditar = ({ conPeso = false, minimo = 1, maximo = 99 } = {}) => ({
	conectar: { titulo: 'Unir', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta'), ...(conPeso ? [numero('peso', 'Peso', { min: minimo, max: maximo, proponer: (m, azar) => azar.entre(Math.max(minimo, -4), Math.min(maximo, 9)) })] : [])], frecuencia: 2 },
	desconectar: { titulo: 'Separar', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], frecuencia: 2 },
	agregarVertice: { titulo: 'Añadir vértice', frecuencia: 1 },
	quitarVertice: { titulo: 'Quitar vértice', campos: [vertice('vertice', 'Vértice')], frecuencia: 1 }
});

/** Los vértices se pueden arrastrar para ordenar el dibujo. */
export const arrastrar = (m, id) => m.vertices.some(v => v.id === id);

export const textosGrafo = {
	'grafo.lleno': { t: 'Con {maximo} vértices el dibujo ya está lleno.' },
	'grafo.vertice': { t: 'Se añade el vértice {vertice}. De momento no está unido a nadie.' },
	'grafo.noEsta': { t: 'El vértice {vertice} no está en el grafo.' },
	'grafo.quitar': { t: 'Quitamos {vertice}. Aristas que se van con él: {cuantas}.' },
	'grafo.quitado': { t: '{vertice} ya no está. Vértices que quedan: {vertices}. Aristas: {aristas}.' },
	'grafo.arista': { t: 'Una arista une {de} con {a}: ahora son vecinos.' },
	'grafo.yaUnidos': { t: '{de} y {a} ya estaban unidos: no se añade otra arista.' },
	'grafo.bucle': { t: 'Una arista de {vertice} a sí mismo no aporta nada aquí. Elige dos vértices distintos.' },
	'grafo.cortar': { t: 'Se corta la arista entre {de} y {a}.' },
	'grafo.cortada': { t: 'Los vértices siguen en su sitio. Aristas que quedan: {aristas}.' },
	'grafo.noUnidos': { t: 'Entre {de} y {a} no hay ninguna arista que cortar.' }
};

/** Añádelos junto a textosGrafo si la clase declara conPeso. */
export const textosPeso = {
	'grafo.aristaPeso': { t: 'Una arista de peso {peso} une {de} con {a}.' },
	'grafo.pesoCambia': { t: '{de} y {a} ya estaban unidos. Su peso pasa de {antes} a {peso}.' }
};

export const casosLimiteGrafo = [
	[['conectar', { de: 'A', a: 'A' }], ['conectar', { de: 'A', a: 'B' }], ['desconectar', { de: 'A', a: 'B' }], ['desconectar', { de: 'A', a: 'B' }], ['conectar', { de: 'A', a: 'B' }], ['quitarVertice', { vertice: 'Z' }]],
	Array.from({ length: 10 }, () => ['agregarVertice', {}])
];

/**
 * Dibuja el grafo. Cada opción recibe el vértice o la arista:
 * pie (texto debajo), insignia, tono, tonoArista, peso (true o función).
 */
export function dibujarGrafo(l, m, ajustes = {}, { pie, insignia, insigniaEn, tono, tonoArista, trazoArista, peso = false, estado, estadoArista } = {}) {
	if (m.vertices.length === 0) {
		l.rotulo('vacio', 0, 0, 'No hay vértices: añade uno.');
		return;
	}
	const sitio = v => ajustes.posiciones?.[v.id] || [v.x, v.y];
	l.grafo(
		m.vertices.map(v => ({ id: v.id, x: sitio(v)[0], y: sitio(v)[1], texto: v.v, pie: pie?.(v), insignia: insignia?.(v), insigniaEn: insigniaEn?.(v), tono: tono?.(v), estado: estado?.(v) })),
		m.aristas.map(e => ({ ...e, peso: peso === true ? e.peso : peso ? peso(e) : undefined, tono: tonoArista?.(e), trazo: trazoArista?.(e), estado: estadoArista?.(e) })),
		{ dirigido: m.dirigido }
	);
}
