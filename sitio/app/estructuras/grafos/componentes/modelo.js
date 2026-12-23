import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/**
 * Lo que comparten las dos versiones: preguntar por dos vértices y editar el
 * grafo sabiendo qué le pasa a la cuenta que ya estaba hecha.
 *
 * Cada una pone lo suyo: olvidar, buscar, separar, sacar, cuantas, comparar,
 * marcasFijas y los «tras…».
 */
export class Componentes extends GrafoEditable {
	static ejemplos = GRAFOS;

	limpiar() {
		if (!this.editando) {
			this.contado = false;
			this.olvidar();
		}
	}

	/** Mientras se cambia el grafo, la cuenta anterior sigue a la vista. */
	sinOlvidar(cambio) {
		this.editando = true;
		cambio();
		this.editando = false;
	}

	conectar(args) {
		const antes = this.aristas.length;
		this.sinOlvidar(() => super.conectar(args));
		if (this.contado && this.aristas.length > antes) {
			this.trasUnir(this.aristas.at(-1));
		}
	}

	desconectar(args) {
		const cortada = this.aristaEntre(args.de, args.a);
		this.sinOlvidar(() => super.desconectar(args));
		if (this.contado && cortada) {
			this.trasCortar(cortada);
		}
	}

	agregarVertice() {
		const antes = this.vertices.map(v => v.id);
		this.sinOlvidar(() => super.agregarVertice());
		const nuevo = this.vertices.find(v => !antes.includes(v.id));
		if (this.contado && nuevo) {
			this.separar(nuevo);
			this.paso('cuenta.unaMas', { nuevo, cuantas: this.cuantas() }, { nuevo: [nuevo, pieza(nuevo)] });
		}
	}

	quitarVertice({ vertice }) {
		const v = this.vertice(vertice);
		const vecinos = v ? this.vecinos(vertice).map(n => n.vertice) : [];
		this.sinOlvidar(() => super.quitarVertice({ vertice }));
		if (!this.contado || !v) {
			return;
		}
		if (vecinos.length === 0) {
			this.sacar(v);
			this.paso('cuenta.unaMenos', { vertice, cuantas: this.cuantas() });
			return;
		}
		this.trasQuitar(v, vecinos);
	}

	/** ¿Hay camino entre dos vértices? Con la cuenta hecha, no hace falta buscarlo. */
	juntos({ de, a }) {
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
		}
		else if (v === w) {
			this.paso('juntos.mismo', { v }, { activo: [v] });
		}
		else if (!this.contado) {
			this.paso('juntos.sinCuenta', { v, w }, { comparando: [v, w] });
		}
		else {
			this.comparar(v, w);
		}
	}

	nombrar({ id, de, a }) {
		return { texto: `${de}–${a}`, id };
	}

	/** También los pasos de editar, que vienen de GrafoEditable, llevan las marcas fijas. */
	paso(clave, datos = {}, marcas = {}, extra = {}) {
		super.paso(clave, datos, { ...this.marcasFijas(), ...marcas }, extra);
	}
}

/** Con un recorrido: cada componente estrena un número y se lo pasa a todos los suyos. */
export class PorRecorrido extends Componentes {
	olvidar() {
		// Vértice → número de su componente.
		this.numero = {};
		// Número → color. Los vértices sueltos no gastan ninguno.
		this.color = {};
		// Con número, pero sin haber mirado todavía a sus vecinos.
		this.espera = [];
		// Hasta qué vértice ha llegado el repaso.
		this.repaso = null;
	}

	buscar() {
		this.limpiar();
		this.contado = true;
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.paso('repaso.inicio');
		for (const v of this.vertices) {
			if (!this.tieneNumero(v)) {
				this.estrenar(v);
			}
		}
		this.repaso = null;
		this.paso(this.claveFinal(), { cuantas: this.cuantas() });
	}

	claveFinal() {
		if (this.vertices.length === 1) {
			return 'fin.unico';
		}
		return this.cuantas() === 1 ? 'fin.una' : 'fin.varias';
	}

	/** Un vértice sin número empieza una componente nueva. */
	estrenar(v) {
		const respuesta = this.preguntarSiguiente(v);
		const numero = this.separar(v);
		const datos = { v, numero, anterior: numero - 1 };
		this.repaso = v.id;
		if (this.vecinos(v.id).length === 0) {
			this.paso('sola', datos, { nuevo: [v, pieza(v)] }, { respuesta });
			return;
		}
		this.color[numero] = Object.keys(this.color).length + 1;
		this.espera = [v.id];
		this.paso(numero === 1 ? 'estrena.primera' : 'estrena', datos, { nuevo: [v, pieza(v)] }, { respuesta });
		this.extender(numero);
		this.paso('completa', { numero, miembros: enumerar(this.miembros(numero)) }, { encontrado: this.miembros(numero) });
	}

	/** El recorrido: cada uno pasa su número a los vecinos que no tengan. */
	extender(numero) {
		let sinNada = [];
		while (this.espera.length > 0) {
			const actual = this.vertice(this.espera[0]);
			const vecinos = this.vecinos(actual.id);
			const nuevos = vecinos.filter(n => !this.tieneNumero(n.vertice));
			if (nuevos.length === 0) {
				this.contar('aristas', vecinos.length);
				sinNada.push(this.espera.shift());
				continue;
			}
			this.contarSinNada(sinNada);
			sinNada = [];
			this.contar('aristas', vecinos.length);
			this.espera.shift();
			nuevos.forEach(n => {
				this.numero[n.vertice.id] = numero;
				this.espera.push(n.vertice.id);
			});
			this.paso('pinta', { actual, numero, nuevos: enumerar(nuevos.map(n => n.vertice.id)) },
				{ activo: [actual], nuevo: nuevos.flatMap(n => [n.vertice, n.arista, pieza(n.vertice)]) });
		}
		this.contarSinNada(sinNada);
	}

	/** Los seguidos que no tienen a quién pasárselo se cuentan de una vez. */
	contarSinNada(ids) {
		if (ids.length > 0) {
			this.paso('sinNada', { cuales: enumerar(ids) }, { activo: ids });
		}
	}

	/** Opciones: el primero sin número, uno que ya lo tiene y otro que podría esperar. */
	preguntarSiguiente(v) {
		const conNumero = this.vertices.filter(u => this.tieneNumero(u)).map(u => u.id);
		const otros = [conNumero[1], this.vertices.filter(u => u !== v && !this.tieneNumero(u)).at(-1)?.id].filter(Boolean);
		if (conNumero.length === 0 || otros.length === 0) {
			return undefined;
		}
		const opciones = [v.id, ...otros].sort();
		return { correcta: opciones.indexOf(v.id), opciones };
	}

	// ---- Después de editar ----------------------------------------------------

	trasUnir({ de, a }) {
		const [v, w] = [this.vertice(de), this.vertice(a)];
		const datos = { v, w, uno: this.numero[de], otro: this.numero[a] };
		if (datos.uno === datos.otro) {
			this.paso('cuenta.igual', datos, { encontrado: [v, w] });
			return;
		}
		this.limpiar();
		this.paso('cuenta.caducaUnir', datos, { comparando: [v, w] });
	}

	trasCortar({ de, a }) {
		this.limpiar();
		this.paso('cuenta.caducaCortar', { v: this.vertice(de), w: this.vertice(a) }, { comparando: [de, a] });
	}

	/** Por un vértice con un solo vecino no pasa ningún camino: los demás siguen igual. */
	trasQuitar(v, vecinos) {
		if (vecinos.length > 1) {
			this.limpiar();
			this.paso('cuenta.caducaQuitar', { vertice: v.id }, { comparando: vecinos });
			return;
		}
		const numero = this.numero[v.id];
		this.sacar(v);
		if (this.miembros(numero).length === 1) {
			delete this.color[numero];
		}
		this.paso('cuenta.quitarExtremo', { vertice: v.id, vecino: vecinos[0], cuantas: this.cuantas() }, { activo: vecinos });
	}

	/** Le da a un vértice el primer número libre. */
	separar(v) {
		const usados = Object.values(this.numero);
		let libre = 1;
		while (usados.includes(libre)) {
			libre++;
		}
		this.numero[v.id] = libre;
		return libre;
	}

	sacar(v) {
		delete this.numero[v.id];
	}

	// ---- Consultas ------------------------------------------------------------

	comparar(v, w) {
		const [uno, otro] = [this.numero[v.id], this.numero[w.id]];
		const si = uno === otro;
		this.paso(si ? 'juntos.si' : 'juntos.no', { v, w, uno, otro }, { [si ? 'encontrado' : 'comparando']: [v, w, pieza(v), pieza(w)] }, { respuesta: 0 });
	}

	tieneNumero(v) {
		return v.id in this.numero;
	}

	miembros(numero) {
		return this.vertices.map(v => v.id).filter(id => this.numero[id] === numero);
	}

	cuantas() {
		return this.numeros().length;
	}

	/** Los números que lleva algún vértice, de menor a mayor. */
	numeros() {
		const llevados = this.vertices.filter(v => this.tieneNumero(v)).map(v => this.numero[v.id]);
		return [...new Set(llevados)].sort((p, q) => p - q);
	}

	/** Número lo llevan todos; color, solo los que tienen compañía. */
	grupoDe(id) {
		const color = this.color[this.numero[id]];
		return id in this.numero ? { color, solo: color === undefined } : undefined;
	}

	marcasFijas() {
		return { frontera: this.espera };
	}

	describir() {
		if (this.cuantas() === 0) {
			return super.describir();
		}
		const numeros = this.numeros();
		const sinNumero = this.vertices.filter(v => !this.tieneNumero(v)).map(v => v.id);
		return `Componentes: ${numeros.length}. ${numeros.map(n => `La ${n}: ${enumerar(this.miembros(n))}`).join('. ')}.${sinNumero.length ? ` Sin número: ${enumerar(sinNumero)}.` : ''}`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** La misma letra en la otra zona del dibujo: la tabla o los árboles. */
export const pieza = v => `aparte.${v.id ?? v}`;
