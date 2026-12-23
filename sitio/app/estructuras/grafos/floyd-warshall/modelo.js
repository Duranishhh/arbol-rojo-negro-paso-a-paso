import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';

// Cada pareja se ve en dos sitios: sus flechas en el grafo y su casilla en la tabla.
export const flecha = (de, a) => `${de}>${a}`;
export const casilla = (de, a) => `${de}-${a}`;

const flechasDe = camino => camino.slice(1).map((a, i) => flecha(camino[i], a));

/**
 * Floyd-Warshall: se prueba cada vértice como escala. Si ir hasta la escala y
 * seguir desde ella suma menos que lo apuntado, se apunta lo nuevo.
 */
export class FloydWarshall extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo = 'cuatro' } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	limpiar() {
		// filas[A][C] existe si se conoce un camino de A a C: { total, previo }.
		// previo es el vértice desde el que se da el último paso hasta C.
		this.filas = null;
		this.conInfinitos = false;
		this.completa = false;
		// Un vértice al que se puede volver restando: entonces no hay distancias.
		this.resta = null;
		this.escala = null;
		this.probadas = [];
		// Las sumas que se están comparando en este paso.
		this.sumas = [];
		// La casilla que se lee al consultar y el camino que se va recuperando.
		this.mira = null;
		this.camino = [];
	}

	distancia(de, a) {
		return this.filas?.[de]?.[a]?.total ?? Infinity;
	}

	/** Todos los que tienen un número en una fila, menos el propio vértice. */
	destinos(de) {
		return this.vertices.filter(v => v.id !== de && this.distancia(de, v.id) < Infinity);
	}

	/** Se recupera de atrás adelante: en la fila de la salida, de previo en previo. */
	ruta(de, a) {
		const camino = [a];
		while (camino[0] !== de) {
			camino.unshift(this.filas[de][camino[0]].previo);
		}
		return camino;
	}

	// ---- Calcular ---------------------------------------------------------------

	calcular() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.empezar();
		for (const k of this.vertices) {
			this.probarEscala(k);
			if (this.resta) {
				this.pararse();
				return;
			}
		}
		this.terminar();
	}

	empezar() {
		this.filas = Object.fromEntries(this.vertices.map(v => [v.id, {}]));
		this.aristas.forEach(e => { this.filas[e.de][e.a] = { total: e.peso, previo: e.de }; });
		this.paso('inicio', { flechas: this.aristas.length }, { nuevo: this.aristas.map(e => casilla(e.de, e.a)) });
		this.vertices.forEach(v => { this.filas[v.id][v.id] = { total: 0, previo: null }; });
		this.conInfinitos = true;
		this.paso('inicio.resto', {}, { nuevo: this.vertices.map(v => casilla(v.id, v.id)) });
	}

	probarEscala(k) {
		this.escala = k.id;
		const salen = this.destinos(k.id);
		const llegan = this.vertices.filter(v => v !== k && this.distancia(v.id, k.id) < Infinity);
		const respuesta = llegan.length === 0 ? 1 : salen.length === 0 ? 2 : 0;
		// Si ni llega ni sale nadie, valdrían dos respuestas: no se pregunta.
		const aislada = llegan.length === 0 && salen.length === 0;
		this.paso(['escala', 'escala.sinEntrada', 'escala.sinSalida'][respuesta], { escala: k, llegan, salen }, { activo: [k] }, aislada ? {} : { respuesta });
		for (const v of llegan) {
			this.repasarFila(v, k, salen);
			if (this.resta) {
				return;
			}
		}
		this.probadas.push(k.id);
		this.escala = null;
	}

	/** Todos los viajes que salen de v y pasan por k. Los que no mejoran se cuentan juntos. */
	repasarFila(v, k, salen) {
		// Se lee antes de tocar la fila, porque el camino se recupera con ella.
		const ida = this.ruta(v.id, k.id);
		let sinMejora = [];
		for (const w of salen) {
			const suma = this.sumar(v, k, w);
			if (suma.total < suma.antes) {
				this.contarSinMejora(v, k, sinMejora, ida);
				sinMejora = [];
				this.mejorar(v, k, w, suma, ida);
				if (this.resta) {
					return;
				}
			}
			else if (v !== w) {
				sinMejora.push(suma);
			}
		}
		this.contarSinMejora(v, k, sinMejora, ida);
		if (salen.length === 1 && salen[0] === v) {
			this.contarSoloVuelta(v, k, ida);
		}
		this.sumas = [];
	}

	sumar(v, k, w) {
		this.contar('comparaciones');
		const [ida, resto] = [this.distancia(v.id, k.id), this.distancia(k.id, w.id)];
		return { de: v.id, a: w.id, ida, resto, total: ida + resto, antes: this.distancia(v.id, w.id) };
	}

	mejorar(v, k, w, suma, ida) {
		const { previo } = this.filas[k.id][w.id];
		const vuelta = this.ruta(k.id, w.id);
		this.filas[v.id][w.id] = { total: suma.total, previo };
		this.sumas = [suma];
		if (v === w) {
			this.resta = { vertice: v.id, camino: [...ida, ...vuelta.slice(1)] };
		}
		const clave = v === w ? 'vuelta.resta' : suma.antes === Infinity ? 'mejora.primera' : 'mejora';
		this.paso(clave, this.datosDe(v, k, w, suma, previo), { ...this.marcasDe(v, k, w, ida, vuelta), nuevo: [casilla(v.id, w.id)] }, { respuesta: 0 });
	}

	contarSinMejora(v, k, sumas, ida) {
		if (sumas.length === 0) {
			return;
		}
		this.sumas = sumas;
		if (sumas.length > 1) {
			const destinos = sumas.map(s => this.vertice(s.a));
			this.paso('iguales', { v, escala: k, destinos }, {
				activo: [k], comparando: [v, ...flechasDe(ida), casilla(v.id, k.id), ...sumas.map(s => casilla(v.id, s.a))]
			});
			return;
		}
		const [suma] = sumas;
		const w = this.vertice(suma.a);
		const marcas = this.marcasDe(v, k, w, ida, this.ruta(k.id, w.id));
		marcas.comparando.push(casilla(v.id, w.id));
		// En un empate las dos respuestas dirían el mismo número.
		const empate = suma.total === suma.antes;
		this.paso(empate ? 'empate' : 'igual', this.datosDe(v, k, w, suma), marcas, empate ? {} : { respuesta: 1 });
	}

	/** De la escala solo se sigue a quien venía: ese viaje acaba donde empezó. */
	contarSoloVuelta(v, k, ida) {
		const total = this.distancia(v.id, k.id) + this.distancia(k.id, v.id);
		this.sumas = [];
		this.paso('soloVuelta', { v, escala: k, total }, this.marcasDe(v, k, v, ida, this.ruta(k.id, v.id)));
	}

	datosDe(v, k, w, { ida, resto, total, antes }, previo = '') {
		return { v, escala: k, w, ida, resto, total, antes, previo };
	}

	/** Las dos mitades del viaje, en el grafo y en la tabla. */
	marcasDe(v, k, w, ida, vuelta) {
		return { activo: [k], comparando: [v, w, ...flechasDe(ida), ...flechasDe(vuelta), casilla(v.id, k.id), casilla(k.id, w.id)] };
	}

	/** Con una vuelta que resta no hay nada más que calcular. */
	pararse() {
		const { vertice, camino } = this.resta;
		this.escala = null;
		this.sumas = [];
		this.paso('vuelta.fin', { v: this.vertice(vertice), camino: camino.join(' → ') }, { error: [...camino, ...flechasDe(camino), casilla(vertice, vertice)] });
	}

	terminar() {
		this.completa = true;
		if (this.aristas.some(e => e.peso < 0)) {
			this.paso('diagonal', {}, { encontrado: this.vertices.map(v => casilla(v.id, v.id)) });
		}
		const n = this.vertices.length;
		const con = this.vertices.reduce((suma, v) => suma + this.destinos(v.id).length, 0);
		const sin = n * (n - 1) - con;
		const clave = this.aristas.length === 0 ? 'fin.sinFlechas' : sin > 0 ? 'fin.sinCamino' : 'fin';
		this.paso(clave, { con, sin });
	}

	// ---- Recuperar un camino ------------------------------------------------------

	consultar({ de, a }) {
		this.camino = [];
		this.mira = null;
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (!this.completa) {
			this.paso(this.resta ? 'consulta.resta' : 'consulta.sinTabla', { de: v, a: w });
			return;
		}
		this.mira = { fila: de, columna: a };
		const total = this.distancia(de, a);
		if (v === w) {
			this.paso('consulta.propio', { de: v }, { encontrado: [v, casilla(de, a)] });
		}
		else if (total === Infinity) {
			this.paso('consulta.no', { de: v, a: w }, { activo: [v], descartado: [w, casilla(de, a)] });
		}
		else {
			this.camino = [a];
			this.paso('consulta.distancia', { de: v, a: w, total }, { activo: [v, w], encontrado: [casilla(de, a)] });
			this.retroceder(v, w, total);
		}
	}

	/** Siempre en la misma fila: la esquina de cada casilla dice qué columna toca después. */
	retroceder(v, w, total) {
		const leidas = [];
		while (this.camino[0] !== v.id) {
			const actual = this.camino[0];
			const { previo } = this.filas[v.id][actual];
			this.camino.unshift(previo);
			this.mira = { fila: v.id, columna: actual };
			const marcas = { solucion: [...this.camino, ...flechasDe(this.camino), ...leidas], activo: [casilla(v.id, actual)] };
			leidas.push(casilla(v.id, actual));
			const datos = { de: v, a: w, actual: this.vertice(actual), previo: this.vertice(previo), total, camino: this.camino.join(' → ') };
			this.paso(previo === v.id ? 'consulta.camino' : 'consulta.previo', datos, marcas);
		}
	}

	describir() {
		if (!this.filas || this.vertices.length === 0) {
			return super.describir();
		}
		const filas = this.vertices.map(v => {
			const destinos = this.destinos(v.id).map(w => `${w.id} a ${this.distancia(v.id, w.id)}`.replace('-', '−'));
			return `desde ${v.id}: ${destinos.join(', ') || 'ningún camino'}`;
		});
		return `${this.completa ? 'Distancias' : 'Distancias por ahora'}, ${filas.join('; ')}.`;
	}
}

/** Lo que costaría cada viaje desde un origen haciendo escala solo en los permitidos. */
export function mejoresPasandoPor(m, origen, permitidos) {
	const mejor = { [origen]: 0 };
	for (let vuelta = 0; vuelta <= permitidos.length; vuelta++) {
		for (const { de, a, peso } of m.aristas) {
			if ((de === origen || permitidos.includes(de)) && de in mejor) {
				mejor[a] = Math.min(mejor[a] ?? Infinity, mejor[de] + peso);
			}
		}
	}
	return mejor;
}
