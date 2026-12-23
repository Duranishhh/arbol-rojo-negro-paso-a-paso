import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';

// Cada pareja se ve en dos sitios: su flecha en el grafo y su casilla en la tabla.
export const flecha = (de, a) => `${de}>${a}`;
export const casilla = (de, a) => `${de}-${a}`;
const enLosDos = (de, a) => [flecha(de, a), casilla(de, a)];

/** La tabla de quién llega a quién y lo que se le puede preguntar. */
export class Cierre extends GrafoEditable {
	static ejemplos = GRAFOS;

	crear({ ejemplo = 'mixto' } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	limpiar() {
		// filas[A][C] existe si A llega a C, y dice cómo se supo: { por: 'B' } si fue
		// pasando por B y { por: null } si no hizo falta pasar por nadie.
		this.filas = null;
		this.completo = false;
		// La fila y la columna que se están leyendo, por el nombre de su vértice.
		this.mira = {};
		// El camino que se enseña al consultar.
		this.camino = [];
	}

	llega(de, a) {
		return Boolean(this.filas?.[de]?.[a]);
	}

	/** Todos los sí que hay en una fila, por orden. */
	destinos(de) {
		return this.vertices.filter(v => this.llega(de, v.id));
	}

	hayFlecha(de, a) {
		return this.aristas.some(e => e.de === de && e.a === a);
	}

	/** Parejas con un sí que nadie había puesto: ni es una flecha ni venía dado. */
	get deducidas() {
		const deducida = (v, w) => !this.hayFlecha(v.id, w.id) && !(this.reflexivo && v === w);
		return this.vertices.flatMap(v => this.destinos(v.id).filter(w => deducida(v, w)).map(w => ({ id: flecha(v.id, w.id), de: v.id, a: w.id })));
	}

	/** Lo que se cuenta al acabar, igual en todas las variantes. */
	terminar() {
		this.completo = true;
		this.mirarDiagonal();
		const total = this.vertices.reduce((suma, v) => suma + this.destinos(v.id).length, 0);
		const nuevas = this.deducidas.length;
		this.paso(this.claveFinal(total, nuevas), { total, nuevas });
	}

	claveFinal(total, nuevas) {
		if (this.aristas.length === 0) {
			return 'fin.sinFlechas';
		}
		if (total === this.vertices.length ** 2) {
			return 'fin.todos';
		}
		if (nuevas === 0) {
			return 'fin.nada';
		}
		return this.reflexivo ? 'fin.reflexivo' : 'fin';
	}

	mirarDiagonal() {
		const ciclos = this.vertices.filter(v => this.llega(v.id, v.id));
		if (ciclos.length === 0) {
			this.paso('diagonal.limpia', {}, { activo: this.vertices.map(v => casilla(v.id, v.id)) });
			return;
		}
		this.paso('diagonal.ciclos', { ciclos }, { encontrado: ciclos.flatMap(v => [v, casilla(v.id, v.id)]) });
	}

	// ---- Preguntar a la tabla -------------------------------------------------

	consultar({ de, a }) {
		this.camino = [];
		this.mira = {};
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (!this.completo) {
			this.paso('consulta.sinTabla', { de: v, a: w });
			return;
		}
		this.contar('casillas');
		this.mira = { fila: de, columna: a };
		if (!this.llega(de, a)) {
			this.paso('consulta.no', { de: v, a: w }, { activo: [v, casilla(de, a)], descartado: w === v ? [] : [w] });
			return;
		}
		this.paso('consulta.si', { de: v, a: w }, { activo: [v, w], encontrado: [casilla(de, a)] });
		this.mira = {};
		this.camino = this.reconstruir(de, a);
		this.contarCamino(v, w);
	}

	contarCamino(v, w) {
		const flechas = this.camino.slice(1).map((a, i) => flecha(this.camino[i], a));
		const clave = flechas.length === 0 ? 'consulta.propio' : flechas.length === 1 ? 'consulta.directo' : 'consulta.camino';
		this.paso(clave, { de: v, a: w, camino: this.camino.join(' → ') }, { solucion: [...flechas, ...this.camino, casilla(v.id, w.id)] });
	}

	/** Cada sí deducido se parte en dos más antiguos, hasta que solo quedan flechas. */
	reconstruir(de, a) {
		const { por } = this.filas[de][a];
		if (por === null) {
			return de === a ? [de] : [de, a];
		}
		return [...this.reconstruir(de, por), ...this.reconstruir(por, a).slice(1)];
	}

	describir() {
		if (!this.filas || this.vertices.length === 0) {
			return super.describir();
		}
		const filas = this.vertices.map(v => {
			const destinos = this.destinos(v.id).map(w => w.id);
			return destinos.length > 0 ? `${v.id} llega a ${destinos.join(', ')}` : `${v.id} no llega a nadie`;
		});
		return `${this.completo ? '' : 'Por ahora, '}${filas.join('; ')}.`;
	}
}

/**
 * Warshall: se prueba cada vértice como escala. Si uno llega a la escala y desde
 * ella se llega a otro, el primero también llega al último.
 */
export class Warshall extends Cierre {
	limpiar() {
		super.limpiar();
		this.escala = null;
		this.probadas = [];
	}

	calcular() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.empezar();
		this.vertices.forEach(k => this.probarEscala(k));
		this.terminar();
	}

	/** Al principio solo se sabe lo que dicen las flechas. */
	empezar() {
		this.filas = Object.fromEntries(this.vertices.map(v => [v.id, {}]));
		this.aristas.forEach(e => { this.filas[e.de][e.a] = { por: null }; });
		this.paso('inicio', { flechas: this.aristas.length }, { nuevo: this.aristas.map(e => casilla(e.de, e.a)) });
	}

	probarEscala(k) {
		this.escala = k.id;
		this.mira = { fila: k.id, columna: k.id };
		const otros = this.vertices.filter(v => v !== k);
		const llegan = otros.filter(v => this.llega(v.id, k.id));
		const salen = otros.filter(v => this.llega(k.id, v.id));
		// Para saber quién llega a la escala hay que leer su columna entera.
		this.contar('casillas', this.vertices.length);
		const respuesta = llegan.length === 0 ? 1 : salen.length === 0 ? 2 : 0;
		if (respuesta === 2) {
			// Y para saber que de ella no se sale, su fila.
			this.contar('casillas', this.vertices.length);
		}
		// Si ni llega ni sale nadie, valdrían dos respuestas: no se pregunta.
		const aislada = llegan.length === 0 && salen.length === 0;
		this.paso(['escala', 'escala.sinEntrada', 'escala.sinSalida'][respuesta], { escala: k, llegan, salen }, this.marcas(), aislada ? {} : { respuesta });
		if (respuesta === 0) {
			llegan.forEach(v => this.completarFila(v, k));
		}
		this.probadas.push(k.id);
		this.escala = null;
		this.mira = {};
	}

	/** Todo lo que alcanza la escala pasa a la fila de quien llega a ella. */
	completarFila(v, k) {
		const alcanza = this.destinos(k.id);
		const nuevos = alcanza.filter(w => !this.llega(v.id, w.id));
		this.contar('casillas', this.vertices.length);
		if (nuevos.length === 0) {
			this.paso('fila.igual', { v, escala: k, alcanza: alcanza.filter(w => w !== k) }, this.marcas(enLosDos(v.id, k.id)), { respuesta: 1 });
			return;
		}
		nuevos.forEach((w, i) => {
			this.filas[v.id][w.id] = { por: k.id };
			this.paso(v === w ? 'atajo.vuelta' : 'atajo', { v, escala: k, w },
				{ ...this.marcas([...enLosDos(v.id, k.id), ...enLosDos(k.id, w.id)]), nuevo: enLosDos(v.id, w.id) }, i === 0 ? { respuesta: 0 } : {});
		});
	}

	/** La escala, las ya probadas y las dos mitades del viaje que se está mirando. */
	marcas(mitades = []) {
		return { visitado: this.probadas, activo: [this.escala], comparando: mitades };
	}
}

/** Con la diagonal puesta de antemano: cada vértice llega a sí mismo sin moverse. */
export class WarshallReflexivo extends Warshall {
	get reflexivo() { return true; }

	empezar() {
		super.empezar();
		this.vertices.forEach(v => { this.filas[v.id][v.id] = { por: null }; });
		this.paso('diagonal.propia', {}, { nuevo: this.vertices.map(v => casilla(v.id, v.id)) });
	}

	/** Aquí la diagonal no dice nada de los ciclos: está llena siempre. */
	mirarDiagonal() {}
}

/** El mismo resultado con un recorrido desde cada vértice: una fila cada vez. */
export class CierrePorRecorridos extends Cierre {
	limpiar() {
		super.limpiar();
		this.origen = null;
		// Descubiertos desde el origen cuyas flechas no se han mirado todavía.
		this.espera = [];
		this.mirados = [];
		// Orígenes con la fila terminada.
		this.hechas = [];
	}

	calcular() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.filas = Object.fromEntries(this.vertices.map(v => [v.id, {}]));
		this.paso('rec.inicio');
		this.vertices.forEach(v => this.rellenarFila(v));
		this.terminar();
	}

	rellenarFila(origen) {
		this.origen = origen.id;
		this.mira = { fila: origen.id };
		if (this.vecinos(origen.id).length === 0) {
			this.hechas.push(origen.id);
			this.paso('rec.filaVacia', { origen }, { activo: [origen] });
		}
		else {
			this.mirarFlechas(origen, origen);
			while (this.espera.length > 0) {
				this.mirarFlechas(origen, this.vertice(this.espera.shift()));
			}
			this.cerrarFila(origen);
		}
		this.origen = null;
		this.mira = {};
	}

	/** Lo que sigue en blanco cuando ya no queda nadie en espera es un no. */
	cerrarFila(origen) {
		this.hechas.push(origen.id);
		this.mirados = [];
		const faltan = this.vertices.filter(v => !this.llega(origen.id, v.id));
		this.paso(faltan.length > 0 ? 'rec.filaCompleta' : 'rec.filaLlena', { origen, faltan }, { activo: [origen] });
	}

	mirarFlechas(origen, actual) {
		const vecinos = this.vecinos(actual.id).map(n => n.vertice);
		const nuevos = vecinos.filter(w => !this.llega(origen.id, w.id));
		this.contar('visitas');
		this.contar('aristas', vecinos.length);
		this.mirados.push(actual.id);
		nuevos.forEach(w => {
			this.filas[origen.id][w.id] = { por: actual === origen ? null : actual.id };
			if (w !== origen) {
				this.espera.push(w.id);
			}
		});
		// Sin flechas que seguir no hay nada que predecir.
		const sePregunta = actual !== origen && vecinos.length > 0;
		this.paso(this.claveDe(origen, actual, vecinos, nuevos), { origen, actual, vecinos, nuevos, cuantos: nuevos.length }, {
			visitado: this.mirados, frontera: this.espera, activo: [actual],
			nuevo: nuevos.flatMap(w => enLosDos(origen.id, w.id)), comparando: vecinos.map(w => flecha(actual.id, w.id))
		}, sePregunta ? { respuesta: nuevos.length > 0 ? 0 : 1 } : {});
	}

	claveDe(origen, actual, vecinos, nuevos) {
		if (actual === origen) {
			return 'rec.sale';
		}
		if (nuevos.length === 0) {
			return vecinos.length > 0 ? 'rec.conocidos' : 'rec.sinFlechas';
		}
		return nuevos.includes(origen) ? 'rec.vuelta' : 'rec.nuevos';
	}
}

/** Adónde se llega con una flecha o más, haciendo escala solo en los permitidos. */
export function alcanzables(m, origen, permitidos = m.vertices.map(v => v.id)) {
	const vistos = new Set();
	const espera = [origen];
	while (espera.length > 0) {
		const actual = espera.pop();
		for (const e of m.aristas) {
			if (e.de === actual && !vistos.has(e.a)) {
				vistos.add(e.a);
				if (permitidos.includes(e.a)) {
					espera.push(e.a);
				}
			}
		}
	}
	return vistos;
}
