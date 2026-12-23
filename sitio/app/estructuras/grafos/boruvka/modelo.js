import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Bastan seis: en doce vértices no caben más grupos de dos o más. */
const TONOS = ['a', 'd', 'b', 'c', 'rojo', 'negro'];
/** El de quien aún está solo. */
const SIN_COLOR = 'vacio';
const PREGUNTAS_POR_RONDA = 2;

/** Borůvka: en cada ronda, todos los grupos eligen a la vez su salida más barata. */
export class Boruvka extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo } = {}) {
		super.crear({ ejemplo, dirigido: false });
	}

	limpiar() {
		this.ronda = 0;
		// Los conjuntos disjuntos: { miembros, tono, elige, cerrado }. «elige» es una arista.
		this.grupos = [];
		// Identificadores de aristas.
		this.elegidas = [];
		this.descartadas = [];
		this.preguntas = 0;
	}

	// ---- Operaciones ----------------------------------------------------------

	construir() {
		this.limpiar();
		if (!this.empezar()) {
			return;
		}
		while (this.abiertos().length > 0) {
			this.hacerRonda();
		}
	}

	/** Una sola ronda, a partir de donde se quedó la anterior. */
	avanzar() {
		if (this.grupos.length === 0) {
			if (!this.empezar()) {
				return;
			}
		}
		else if (this.abiertos().length === 0) {
			this.contarPaso('nada.terminado', { grupos: this.grupos.length });
			return;
		}
		this.hacerRonda();
	}

	// ---- Las partes del algoritmo ---------------------------------------------

	/** Devuelve si hay algo que unir. */
	empezar() {
		if (this.vertices.length < 2 || this.aristas.length === 0) {
			this.paso(this.vertices.length === 0 ? 'nada.vacio' : this.vertices.length === 1 ? 'nada.unSolo' : 'nada.sinAristas');
			return false;
		}
		this.grupos = this.vertices.map(v => ({ miembros: [v.id], tono: SIN_COLOR, elige: null, cerrado: false }));
		this.paso('grupos.inicio', { cuantos: this.grupos.length });
		if (new Set(this.aristas.map(e => e.peso)).size < this.aristas.length) {
			this.paso('regla.empates');
		}
		this.cerrarGrupos();
		return true;
	}

	hacerRonda() {
		this.ronda++;
		this.preguntas = 0;
		this.contar('rondas');
		const abiertos = this.abiertos();
		this.contarPaso(this.ronda === 1 ? 'ronda.primera' : 'ronda.otra', { ronda: this.ronda, grupos: abiertos.length });
		abiertos.forEach(grupo => this.elegir(grupo));
		this.anadir();
		this.fundir();
		if (this.grupos.length > 1) {
			this.descartar();
			this.cerrarGrupos();
		}
		if (this.abiertos().length === 0) {
			this.terminar();
		}
	}

	/** Un grupo mira sus salidas y se queda con la más barata. */
	elegir(grupo) {
		const salidas = this.salidas(grupo).sort(compararAristas);
		const [mejor, ...otras] = salidas;
		const empatadas = salidas.filter(e => e.peso === mejor.peso).length;
		const repetida = this.grupos.some(g => g.elige === mejor.id);
		const caso = otras.length === 0 ? 'unica' : empatadas > 1 ? 'empate' : 'barata';
		const respuesta = repetida || caso === 'unica' ? null : this.preguntar(mejor, otras);

		grupo.elige = mejor.id;
		this.contar('aristas', salidas.length);
		this.contarPaso(
			`elige.${caso}${repetida ? '.repetida' : ''}`,
			{ grupo: enumerar(grupo.miembros), arista: nombrar(mejor), peso: mejor.peso, salen: salidas.length, empatadas },
			{ activo: grupo.miembros.flatMap(id => [id, enGrupo({ id })]), nuevo: [mejor, eleccion(grupo)], comparando: otras },
			respuesta ? { respuesta } : {}
		);
	}

	/** Pocas por ronda: la decisión es siempre la misma y cansa repetirla. */
	preguntar(mejor, otras) {
		if (this.preguntas >= PREGUNTAS_POR_RONDA) {
			return null;
		}
		this.preguntas++;
		// Una arista más barata que está en otra parte del grafo es el despiste más creíble.
		const lejana = this.aristas
			.filter(e => e.peso < mejor.peso && !this.elegidas.includes(e.id) && !this.descartadas.includes(e.id))
			.sort(compararAristas)[0];
		const opciones = [mejor, otras[0], lejana ?? otras[1]].filter(Boolean).sort((e, f) => (nombre(e) < nombre(f) ? -1 : 1));
		return { correcta: opciones.indexOf(mejor), opciones: opciones.map(e => `${nombre(e)}, de peso ${e.peso}`) };
	}

	/** Entran a la vez. La que han elegido dos grupos entra una sola vez. */
	anadir() {
		const elecciones = this.elecciones();
		const nuevas = [...new Set(elecciones)].map(id => this.arista(id));
		this.elegidas.push(...nuevas.map(e => e.id));
		this.contar('elegidas', nuevas.length);
		this.contar('peso', sumar(nuevas));
		this.contarPaso(nuevas.length === 1 ? 'anade.misma' : 'anade', { grupos: elecciones.length, cuantas: nuevas.length, aristas: enumerar(nuevas.map(nombre).sort()) }, { nuevo: nuevas });
	}

	/** Cada arista nueva junta los grupos de sus dos extremos. */
	fundir() {
		const antes = this.grupos.length;
		const nuevas = [...new Set(this.elecciones())].map(id => this.arista(id));
		let bloques = this.grupos.map(g => [g]);
		for (const { de, a } of nuevas) {
			const unidos = bloques.filter(b => b.some(g => g.miembros.includes(de) || g.miembros.includes(a)));
			bloques = [...bloques.filter(b => !unidos.includes(b)), unidos.flat()];
		}
		this.grupos = bloques.map(juntar).sort((g, h) => (g.miembros[0] < h.miembros[0] ? -1 : 1));
		this.repartirColores();
		const grupos = this.grupos.length;
		const extra = antes > 2 ? { respuesta: opcionesDeGrupos(antes, grupos) } : {};
		this.contarPaso(grupos === 1 ? 'funde.todos' : 'funde', { antes, grupos }, {}, extra);
	}

	repartirColores() {
		for (const grupo of this.grupos) {
			if (grupo.miembros.length > 1 && grupo.tono === SIN_COLOR) {
				grupo.tono = TONOS.find(t => this.grupos.every(g => g.tono !== t));
			}
		}
	}

	/** Las que han quedado dentro de un grupo ya no pueden servir. */
	descartar() {
		const dentro = this.inutiles();
		if (dentro.length === 0) {
			return;
		}
		this.descartadas.push(...dentro.map(e => e.id));
		this.contarPaso('descarta', { aristas: enumerar(dentro.map(nombre).sort()), cuantas: dentro.length }, { error: dentro });
	}

	/** Un grupo sin salidas ya es una parte completa del grafo. */
	cerrarGrupos() {
		const nuevos = this.abiertos().filter(g => this.salidas(g).length === 0);
		if (nuevos.length === 0) {
			return;
		}
		nuevos.forEach(g => { g.cerrado = true; });
		const suyos = nuevos.flatMap(g => g.miembros).flatMap(id => [id, enGrupo({ id })]);
		this.contarPaso(nuevos.length === 1 ? 'sinSalida' : 'sinSalida.varios', { grupo: enumerar(nuevos[0].miembros), cuantos: nuevos.length }, { visitado: suyos });
	}

	terminar() {
		this.grupos.forEach(g => { g.cerrado = true; });
		this.descartadas.push(...this.inutiles().map(e => e.id));
		// Las de todas las rondas, no solo las de la última.
		const sobran = this.descartadas.length;
		const datos = { grupos: this.grupos.length, vertices: this.vertices.length, rondas: this.ronda, elegidas: this.elegidas.length, peso: this.pesoTotal(), sobran };
		this.contarPaso(this.grupos.length > 1 ? 'fin.partes' : sobran > 0 ? 'fin.sobran' : 'fin.justas', datos);
	}

	// ---- Consultas ------------------------------------------------------------

	arista(id) {
		return this.aristas.find(e => e.id === id);
	}

	grupoDe(vertice) {
		return this.grupos.find(g => g.miembros.includes(vertice.id));
	}

	/** Los que todavía pueden unirse a otro. */
	abiertos() {
		return this.grupos.filter(g => !g.cerrado && this.grupos.length > 1);
	}

	/** Las aristas con un solo extremo dentro del grupo. */
	salidas({ miembros }) {
		return this.aristas.filter(e => miembros.includes(e.de) !== miembros.includes(e.a));
	}

	/** Las que quedan entre vértices ya unidos, sin ser del árbol ni estar descartadas. */
	inutiles() {
		return this.aristas.filter(e => !this.elegidas.includes(e.id) && !this.descartadas.includes(e.id) && this.grupos.some(g => g.miembros.includes(e.de) && g.miembros.includes(e.a)));
	}

	/** Lo que ha elegido cada grupo en esta ronda, con repeticiones. */
	elecciones() {
		return this.grupos.map(g => g.elige).filter(Boolean);
	}

	pesoTotal() {
		return sumar(this.elegidas.map(id => this.arista(id)));
	}

	/** Un paso con lo ya decidido, más las marcas propias de ese momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const propias = new Set(Object.values(marcas).flat().map(x => x.id ?? x));
		const resto = ids => ids.filter(id => !propias.has(id));
		const enEspera = this.elecciones().filter(id => !this.elegidas.includes(id));
		this.paso(clave, datos, { solucion: resto(this.elegidas), descartado: resto(this.descartadas), frontera: resto(enEspera), ...marcas }, extra);
	}

	describir() {
		if (this.grupos.length === 0) {
			const aristas = this.aristas.map(e => `${nombre(e)}, peso ${e.peso}`);
			return this.vertices.length === 0 ? super.describir() : `Grafo no dirigido: ${aristas.join('; ') || 'sin aristas'}.`;
		}
		const elegidas = this.elegidas.map(id => nombre(this.arista(id)));
		const grupos = this.grupos.map(g => g.miembros.join(', ') + (g.elige ? ` (elige ${nombre(this.arista(g.elige))})` : ''));
		return `Ronda ${this.ronda}. Aristas del árbol: ${elegidas.join('; ') || 'ninguna'}. Peso total: ${this.pesoTotal()}. Grupos: ${grupos.join('; ')}.`;
	}
}

/** Varios grupos en uno, con el color del mayor que ya tuviera. */
function juntar(grupos) {
	if (grupos.length === 1) {
		return grupos[0];
	}
	const conColor = grupos.filter(g => g.tono !== SIN_COLOR).sort((g, h) => h.miembros.length - g.miembros.length);
	return { miembros: grupos.flatMap(g => g.miembros).sort(), tono: conColor[0]?.tono ?? SIN_COLOR, elige: null, cerrado: false };
}

/** Cuántos grupos quedan: el número bueno entre los que tiene al lado. */
function opcionesDeGrupos(antes, grupos) {
	const cerca = [grupos - 1, grupos, grupos + 1, grupos + 2].filter(n => n >= 1 && n <= antes).slice(0, 3);
	return { correcta: cerca.indexOf(grupos), opciones: cerca.map(String) };
}

const sumar = aristas => aristas.reduce((suma, e) => suma + e.peso, 0);

/** Por peso y, si empatan, por nombre: así no hay nunca dos iguales y no se cierran ciclos. */
export const compararAristas = (e, f) => e.peso - f.peso || (nombre(e) < nombre(f) ? -1 : 1);

// ---- Nombres --------------------------------------------------------------------

/** Sin sentido: A–C y C–A son la misma, y se escribe en orden alfabético. */
export const nombre = e => [e.de, e.a].sort().join('–');
export const nombrar = e => ({ texto: nombre(e), id: e.id });
export const enGrupo = v => `grupo.${v.id}`;
export const eleccion = g => `elige.${g.miembros[0]}`;
