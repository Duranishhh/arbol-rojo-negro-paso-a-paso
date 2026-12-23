import { Modelo } from '../../../nucleo/modelo.js';
import { EJEMPLOS, nodo, plantar } from './arboles.js';

export const MAX_NODOS = 15;
export const MAX_NIVELES = 6;

const LADOS = { izq: 'izquierda', der: 'derecha' };

/** Un árbol binario que se puede retocar y la salida que deja un recorrido. */
class ArbolRecorrible extends Modelo {
	crear({ ejemplo = 'letras' } = {}) {
		this.raiz = plantar(EJEMPLOS[ejemplo].arbol);
		this.limpiar();
	}

	/** Borra lo que dejó el último recorrido. */
	limpiar() {
		this.salida = [];
		this.maximo = 0;
	}

	/** Prepara un recorrido. Devuelve false si no hay árbol que recorrer. */
	empezar() {
		this.limpiar();
		if (!this.raiz) {
			this.paso('vacio');
		}
		return Boolean(this.raiz);
	}

	/** Visitar es usar el valor del nodo. Aquí, escribirlo en la salida. */
	visitar(n) {
		this.salida.push({ id: `s-${n.id}`, v: n.v, desde: `/${n.id}` });
		this.contar('visitas');
	}

	// ---- Retocar el árbol -----------------------------------------------------

	colgar({ nombre, padre, lado }) {
		this.limpiar();
		const repetido = this.buscar(nombre);
		if (repetido) {
			this.paso('colgar.repetido', { nodo: repetido }, { activo: [repetido] });
			return;
		}
		if (this.nodos().length >= MAX_NODOS) {
			this.paso('colgar.lleno', { maximo: MAX_NODOS });
			return;
		}
		const nuevo = nodo(nombre);
		if (!this.raiz) {
			this.raiz = nuevo;
			this.paso('colgar.raiz', { nodo: nuevo }, { nuevo: [nuevo] });
			return;
		}
		const de = this.buscar(padre);
		if (!de) {
			this.paso('noEsta', { nombre: padre });
			return;
		}
		if (de[lado]) {
			this.paso('colgar.ocupado', { padre: de, hijo: de[lado], lado: LADOS[lado] }, { activo: [de[lado]] });
			return;
		}
		if (this.nivelDe(de) >= MAX_NIVELES) {
			this.paso('colgar.hondo', { maximo: MAX_NIVELES });
			return;
		}
		de[lado] = nuevo;
		this.paso('colgar.fin', { nodo: nuevo, padre: de, lado: LADOS[lado] }, { nuevo: [nuevo] });
	}

	quitar({ nodo: nombre }) {
		this.limpiar();
		const n = this.buscar(nombre);
		if (!n) {
			this.paso('noEsta', { nombre });
			return;
		}
		const rama = this.nodos(n);
		this.paso(rama.length > 1 ? 'quitar.rama' : 'quitar.hoja', { nodo: n, resto: rama.slice(1) }, { borrar: rama });
		const padre = this.nodos().find(p => p.izq === n || p.der === n);
		if (padre) {
			padre[padre.izq === n ? 'izq' : 'der'] = null;
		}
		else {
			this.raiz = null;
		}
		this.paso(this.raiz ? 'quitar.fin' : 'quitar.vacio', { quedan: this.nodos().length });
	}

	// ---- Consultas ------------------------------------------------------------

	/** La rama de n con n delante. No es un recorrido para enseñar: solo una lista. */
	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.izq), ...this.nodos(n.der)] : [];
	}

	buscar(id) {
		return this.nodos().find(n => n.id === id) || null;
	}

	altura(n = this.raiz) {
		return n ? 1 + Math.max(this.altura(n.izq), this.altura(n.der)) : 0;
	}

	/** La raíz está en el nivel 1. */
	nivelDe(n, desde = this.raiz) {
		if (!desde) {
			return Infinity;
		}
		return desde === n ? 1 : 1 + Math.min(this.nivelDe(n, desde.izq), this.nivelDe(n, desde.der));
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = Object.keys(LADOS).filter(lado => n[lado]).map(lado => `a la ${LADOS[lado]}, ${decir(n[lado])}`);
			return n.v + (hijos.length ? ` (${hijos.join('; ')})` : '');
		};
		return `Raíz ${decir(this.raiz)}.${this.decirSalida()}`;
	}

	decirSalida() {
		return this.salida.length ? ` Han salido: ${this.salida.map(s => s.v).join(', ')}.` : '';
	}
}

// ---- En profundidad -----------------------------------------------------------

// Lo que puede tocar en cada nodo, en el orden de las opciones de la pregunta.
const VISITAR = 0;
const POR_LADO = { izq: 1, der: 2 };
const VOLVER = 3;

// Las dos respuestas posibles cuando se lleva la pila a mano.
const APILAR = { respuesta: 0 };
const SACAR = { respuesta: 1 };

/**
 * Los tres recorridos en profundidad hacen lo mismo en cada nodo: visitarlo,
 * recorrer su izquierda y recorrer su derecha. Solo cambia el orden, que cada
 * uno declara en «orden».
 */
class EnProfundidad extends ArbolRecorrible {
	limpiar() {
		super.limpiar();
		this.pila = [];
		// La pila guarda llamadas a medias o, sin recursión, nodos pendientes.
		this.propia = false;
	}

	recorrer() {
		if (!this.empezar()) {
			return;
		}
		this.apilar(this.raiz, 'recién llegado');
		this.contar('llamadas');
		this.paso('raiz', { nodo: this.raiz }, this.marcas(this.raiz));
		this.atender(this.raiz);
		this.pila.pop();
		this.paso(`${this.clave}.fin`, { raiz: this.raiz, salida: this.salida, maximo: this.maximo }, this.marcas());
	}

	/** Una llamada: las tres tareas del nodo, en el orden de este recorrido. */
	atender(n) {
		for (const tarea of this.orden) {
			if (tarea === 'visitar') {
				this.visitar(n);
				this.pila.at(-1).nota = 'ya visitado';
				this.explicarVisita(n);
			}
			else if (n[tarea]) {
				this.bajar(n, tarea);
				this.atender(n[tarea]);
				this.volver(n, tarea);
			}
		}
	}

	bajar(padre, lado) {
		const hijo = padre[lado];
		this.pila.at(-1).nota = `espera su ${LADOS[lado]}`;
		this.apilar(hijo, 'recién llegado');
		this.contar('llamadas');
		const caso = lado === 'der' && !padre.izq ? 'soloDer' : lado;
		this.paso(`${this.clave}.${caso}`, { padre, nodo: hijo }, this.marcas(hijo, `${padre.id}.${lado}`), { respuesta: POR_LADO[lado] });
	}

	volver(padre, lado) {
		const hijo = padre[lado];
		this.pila.pop();
		this.pila.at(-1).nota = `${LADOS[lado]} hecha`;
		const motivo = this.motivoDeVolver(hijo);
		this.paso(`volver.${motivo}`, { nodo: hijo, padre }, this.marcas(padre, `${padre.id}.${lado}`), motivo === 'todo' ? {} : { respuesta: VOLVER });
	}

	motivoDeVolver(n) {
		return n.der ? 'todo' : 'sinDer';
	}

	/** Lo que se ve en todos los pasos: quién ha salido, quién espera y dónde estamos. */
	marcas(actual, enlace) {
		return { frontera: this.pila.map(p => p.de), visitado: this.salida.map(s => s.v), activo: [actual, enlace] };
	}

	marcasDeVisita(n) {
		return { ...this.marcas(n), nuevo: [this.salida.at(-1)] };
	}

	// ---- La pila --------------------------------------------------------------

	apilar(n, nota = '') {
		this.pila.push({ id: `p-${n.id}`, v: n.v, de: n.id, desde: `/${n.id}`, nota });
		this.maximo = Math.max(this.maximo, this.pila.length);
	}

	/** Saca el de arriba, lo visita y lo devuelve. */
	sacarYVisitar() {
		const n = this.buscar(this.pila.pop().de);
		this.visitar(n);
		return n;
	}

	/** Lo mismo sin recursión: la pila la lleva el propio recorrido. */
	conPila() {
		if (this.empezar()) {
			this.propia = true;
			this.recorrerConPila();
			this.paso('pila.fin', { salida: this.salida, maximo: this.maximo }, this.marcas());
		}
	}
}

export class Preorden extends EnProfundidad {
	get clave() { return 'pre'; }
	get orden() { return ['visitar', 'izq', 'der']; }

	explicarVisita(n) {
		this.paso('pre.visita', { nodo: n }, this.marcasDeVisita(n), n === this.raiz ? { respuesta: VISITAR } : {});
	}

	motivoDeVolver(n) {
		return !n.izq && !n.der ? 'hoja' : super.motivoDeVolver(n);
	}

	recorrerConPila() {
		this.apilar(this.raiz);
		this.paso('pre.pila.raiz', { nodo: this.raiz }, this.marcas(this.raiz));
		while (this.pila.length > 0) {
			const n = this.sacarYVisitar();
			const dos = n.izq && n.der;
			this.paso(n.izq || n.der ? 'pre.pila.sale' : 'pre.pila.hoja', { nodo: n }, this.marcasDeVisita(n));
			// En una pila sale antes lo último que entra: la izquierda, encima.
			for (const lado of ['der', 'izq'].filter(l => n[l])) {
				this.apilar(n[lado]);
				this.paso(`pre.pila.${dos ? lado : 'unico'}`, { nodo: n, hijo: n[lado] }, this.marcas(n[lado], `${n.id}.${lado}`), dos && lado === 'der' ? { respuesta: 0 } : {});
			}
		}
	}
}

export class Inorden extends EnProfundidad {
	get clave() { return 'in'; }
	get orden() { return ['izq', 'visitar', 'der']; }

	explicarVisita(n) {
		this.paso(n.izq ? 'in.visita' : 'in.visita.sinIzq', { nodo: n }, this.marcasDeVisita(n), { respuesta: VISITAR });
	}

	recorrerConPila() {
		this.apilar(this.raiz);
		this.paso('in.pila.raiz', { nodo: this.raiz }, this.marcas(this.raiz));
		let n = this.bajarApilando(this.raiz);
		while (this.pila.length > 0) {
			const anterior = n;
			n = this.sacarYVisitar();
			this.paso(anterior === n ? 'in.pila.sale' : 'in.pila.sinDer', { nodo: n, anterior }, this.marcasDeVisita(n), SACAR);
			if (n.der) {
				// Con la pila vacía no hay nada que preguntar: solo se puede apilar.
				const pregunta = this.pila.length > 0 ? APILAR : {};
				this.apilar(n.der);
				this.paso('in.pila.der', { padre: n, nodo: n.der }, this.marcas(n.der, `${n.id}.der`), pregunta);
				n = this.bajarApilando(n.der);
			}
		}
	}

	/** Apila toda la bajada por la izquierda y devuelve el último. */
	bajarApilando(n) {
		while (n.izq) {
			this.apilar(n.izq);
			this.paso('in.pila.baja', { padre: n, nodo: n.izq }, this.marcas(n.izq, `${n.id}.izq`), APILAR);
			n = n.izq;
		}
		return n;
	}
}

export class Postorden extends EnProfundidad {
	get clave() { return 'post'; }
	get orden() { return ['izq', 'der', 'visitar']; }

	explicarVisita(n) {
		this.paso(n.izq || n.der ? 'post.visita' : 'post.visita.hoja', { nodo: n }, this.marcasDeVisita(n), { respuesta: VISITAR });
	}

	motivoDeVolver() {
		return 'todo';
	}

	recorrerConPila() {
		this.apilar(this.raiz);
		this.paso('post.pila.raiz', { nodo: this.raiz }, this.marcas(this.raiz));
		this.bajarApilando(this.raiz);
		while (this.pila.length > 0) {
			const n = this.buscar(this.pila.at(-1).de);
			const ultimo = this.salida.at(-1)?.v;
			// Si lo último que salió es su hijo derecho, ya venimos de esa rama.
			if (n.der && n.der.v !== ultimo) {
				this.apilar(n.der);
				this.paso('post.pila.der', { padre: n, nodo: n.der }, this.marcas(n.der, `${n.id}.der`), APILAR);
				this.bajarApilando(n.der);
				continue;
			}
			this.sacarYVisitar();
			this.paso(`post.pila.${n.der ? 'sale' : n.izq ? 'sinDer' : 'hoja'}`, { nodo: n, ultimo }, this.marcasDeVisita(n), SACAR);
		}
	}

	bajarApilando(n) {
		for (; n.izq; n = n.izq) {
			this.apilar(n.izq);
			this.paso('post.pila.baja', { padre: n, nodo: n.izq }, this.marcas(n.izq, `${n.id}.izq`), APILAR);
		}
	}
}

// ---- Por niveles --------------------------------------------------------------

export class PorNiveles extends ArbolRecorrible {
	limpiar() {
		super.limpiar();
		this.cola = [];
	}

	recorrer() {
		if (!this.empezar()) {
			return;
		}
		this.encolar(this.raiz);
		this.paso('niv.raiz', { nodo: this.raiz }, this.marcas(this.raiz));
		let nivel = [];
		let faltan = 1;
		while (this.cola.length > 0) {
			if (nivel.length === 0 && this.soloQuedanHojas()) {
				this.sacarHojas();
				break;
			}
			const enCola = this.cola.map(c => c.v);
			const n = this.buscar(this.cola.shift().de);
			this.visitar(n);
			nivel.push(n);
			this.paso(n.izq || n.der ? 'niv.sale' : 'niv.sale.hoja', { nodo: n }, { ...this.marcas(n), nuevo: [this.salida.at(-1)] }, preguntarQuien(enCola));
			for (const lado of ['izq', 'der'].filter(l => n[l])) {
				this.encolar(n[lado]);
				this.paso(`niv.${lado}`, { nodo: n, hijo: n[lado] }, this.marcas(n[lado], `${n.id}.${lado}`));
			}
			if (--faltan === 0 && this.cola.length > 0) {
				this.paso('niv.nivel', { nivel, cola: this.cola }, this.marcas());
				nivel = [];
				faltan = this.cola.length;
			}
		}
		this.paso('niv.fin', { salida: this.salida, maximo: this.maximo }, this.marcas());
	}

	/** Muchas hojas seguidas no enseñan nada nuevo una a una: se cuentan de golpe. */
	soloQuedanHojas() {
		return this.cola.length > 4 && this.cola.map(c => this.buscar(c.de)).every(n => !n.izq && !n.der);
	}

	sacarHojas() {
		const hojas = this.cola;
		this.cola = [];
		hojas.forEach(h => this.visitar(this.buscar(h.de)));
		this.paso('niv.hojas', { hojas }, this.marcas());
	}

	encolar(n) {
		this.cola.push({ id: `c-${n.id}`, v: n.v, de: n.id, desde: `/${n.id}` });
		this.maximo = Math.max(this.maximo, this.cola.length);
	}

	marcas(actual, enlace) {
		return { frontera: this.cola.map(c => c.de), visitado: this.salida.map(s => s.v), activo: [actual, enlace] };
	}
}

/** Pregunta quién sale de la cola, con las opciones en orden alfabético. */
function preguntarQuien(cola) {
	if (cola.length < 2) {
		return {};
	}
	const opciones = [cola[0], ...cola.slice(1).slice(-2)].sort();
	return { respuesta: { correcta: opciones.indexOf(cola[0]), opciones } };
}

// ---- Los tres a la vez --------------------------------------------------------

export const LISTAS = { izq: 'pre', abajo: 'in', der: 'post' };

/**
 * Los toques de un trazo que rodea el árbol pegado a él, en orden. A cada nodo lo
 * toca tres veces: por la izquierda, por debajo y por la derecha.
 */
export function vuelta(n) {
	return n ? [[n, 'izq'], ...vuelta(n.izq), [n, 'abajo'], ...vuelta(n.der), [n, 'der']] : [];
}

export class Contorno extends ArbolRecorrible {
	limpiar() {
		super.limpiar();
		this.toques = 0;
		this.listas = { pre: [], in: [], post: [] };
	}

	rodear() {
		if (!this.empezar()) {
			return;
		}
		this.paso('vuelta.inicio', { raiz: this.raiz });
		for (const [n, lado] of vuelta(this.raiz)) {
			this.toques++;
			this.contar('toques');
			const nombre = LISTAS[lado];
			const escrito = { id: `${nombre}-${n.id}`, v: n.v, desde: `/${n.id}` };
			this.listas[nombre].push(escrito);
			this.paso(`vuelta.${lado}`, { nodo: n }, { visitado: this.listas.post.map(d => d.v), activo: [n], nuevo: [escrito] }, { respuesta: Object.keys(LISTAS).indexOf(lado) });
		}
		this.paso('vuelta.fin', {}, { visitado: this.nodos() });
	}

	decirSalida() {
		const titulos = { pre: 'Preorden', in: 'Inorden', post: 'Postorden' };
		return Object.keys(titulos).filter(lista => this.listas[lista].length > 0)
			.map(lista => ` ${titulos[lista]}: ${this.listas[lista].map(d => d.v).join(', ')}.`).join('');
	}
}
