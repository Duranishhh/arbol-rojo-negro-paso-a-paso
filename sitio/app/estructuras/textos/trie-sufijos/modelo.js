import { Modelo } from '../../../nucleo/modelo.js';
import { compararLetras, entreComillas, leer } from '../../_comun/palabras.js';

/** Señala dónde acaba el texto. Va antes que cualquier letra del alfabeto. */
export const MARCA = '$';

/**
 * Trie con todos los sufijos de un texto. Cada nodo guarda la letra de la rama que
 * llega a él y, si ahí termina un sufijo, la posición del texto donde empieza:
 * { id, letra, posicion, hijos }.
 */
export class TrieDeSufijos extends Modelo {
	crear({ marca = 'si' }) {
		this.conMarca = marca === 'si';
		this.texto = [];
		this.raiz = this.nodo(null);
		this.soltar();
	}

	nodo(letra) {
		return { id: this.id(), letra, posicion: null, hijos: [] };
	}

	// ---- Lo que se tiene entre manos ----------------------------------------------

	/** Pone unas letras en la cinta de trabajo y se coloca en la raíz. */
	empezar(titulo, letras) {
		this.titulo = titulo;
		this.cinta = letras;
		this.leidas = 0;
		this.camino = [this.raiz];
	}

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.titulo = null;
		this.cinta = null;
		this.leidas = 0;
		this.camino = [this.raiz];
		this.desde = 0;
		this.zona = null;
		this.apariciones = null;
	}

	get actual() {
		return this.camino.at(-1);
	}

	get escrito() {
		return entreComillas(leer(this.cinta));
	}

	get letrasDelTexto() {
		return this.conMarca ? this.texto.slice(0, -1) : this.texto;
	}

	/** El texto tal y como lo escribió el alumno, sin la marca. */
	get original() {
		return entreComillas(leer(this.letrasDelTexto));
	}

	/** Un nodo se nombra por lo que se lee al llegar a él. */
	nombrar(camino = this.camino) {
		const { id } = camino.at(-1);
		return camino.length === 1 ? { texto: 'la raíz', id } : entreComillas(textoDe(camino), id);
	}

	rama(nodo, letra) {
		return nodo.hijos.find(h => h.letra.v === letra.v);
	}

	// ---- Construir ------------------------------------------------------------------

	construir({ texto }) {
		this.soltar();
		this.raiz = this.nodo(null);
		this.camino = [this.raiz];
		this.texto = [...texto, ...(this.conMarca ? [MARCA] : [])].map(letra => this.dato(letra));
		this.paso(this.conMarca ? 'construir.inicio' : 'construir.inicioSin', { texto: this.original }, { nuevo: this.conMarca ? [this.texto.at(-1)] : [] });
		this.texto.forEach((_, i) => this.guardarSufijo(i));
		this.soltar();
		this.paso('construir.fin', { letras: this.letrasDelTexto.length, cuantos: this.texto.length, nodos: this.caminos().length });
	}

	/** Sigue lo que ya tiene camino y crea lo que falta. */
	guardarSufijo(desde) {
		this.desde = desde;
		this.empezar(`Sufijo ${desde}`, this.texto.slice(desde).map(letra => this.copia(letra)));
		const comun = this.seguirLoQueHaya();
		const { rotulos, respuesta } = this.opcionesComun(comun);
		const datos = { sufijo: this.escrito, posicion: desde, letra: entreComillas(this.cinta[0].v), ...rotulos };
		// Con el trie vacío no hay nada que preguntar.
		const extra = desde === 0 ? {} : { respuesta };
		const falta = comun < this.cinta.length;
		if (comun > 0) {
			this.paso(falta ? 'construir.comparte' : 'construir.todo', { ...datos, comun: this.nombrar() }, { visitado: this.camino.slice(1, -1), activo: [this.actual] }, extra);
		}
		if (!falta) {
			this.actual.posicion = desde;
			this.paso('construir.dentro', datos, { activo: [this.actual] });
		}
		else if (comun > 0) {
			this.crearLoQueFalta('construir.sigue', datos);
		}
		else {
			this.crearLoQueFalta(this.claveEntero(), datos, extra);
		}
	}

	/** Cómo se cuenta un sufijo que no comparte nada: el primero y el que solo tiene la marca van aparte. */
	claveEntero() {
		if (this.desde === 0) {
			return 'construir.primero';
		}
		return this.cinta[0].v === MARCA ? 'construir.soloMarca' : 'construir.entero';
	}

	/** Crea las ramas del resto del sufijo y apunta en la hoja dónde empieza. */
	crearLoQueFalta(clave, datos, extra) {
		const resto = this.cinta.slice(this.leidas);
		const nuevos = this.crearRamas(resto);
		this.actual.posicion = this.desde;
		const enlaces = nuevos.flatMap(n => [`${n.id}.sale`, `${n.id}.llega`]);
		this.paso(clave, { ...datos, resto: entreComillas(leer(resto)) }, { nuevo: [this.actual, ...enlaces] }, extra);
	}

	/** Avanza por las ramas que ya existen. Devuelve cuántas letras tenían camino. */
	seguirLoQueHaya() {
		for (const letra of this.cinta) {
			const siguiente = this.rama(this.actual, letra);
			if (!siguiente) {
				break;
			}
			this.camino = [...this.camino, siguiente];
			this.leidas++;
		}
		return this.leidas;
	}

	/** Cada letra baja directamente desde el texto hasta su rama. */
	crearRamas(letras) {
		const nuevos = letras.map(letra => this.nodo({ ...this.copia(letra), desde: letra.desde }));
		for (const nuevo of nuevos) {
			this.actual.hijos.push(nuevo);
			this.actual.hijos.sort((a, b) => compararLetras(a.letra.v, b.letra.v));
			this.camino = [...this.camino, nuevo];
			this.contar('creados');
		}
		this.leidas = this.cinta.length;
		return nuevos;
	}

	/** Tres respuestas creíbles para «¿qué parte tiene ya camino?», de menos a más letras. */
	opcionesComun(comun) {
		const largo = this.cinta.length;
		const posibles = [comun, comun + 1, comun - 1, comun + 2, comun - 2].filter(n => n >= 0 && n <= largo).slice(0, 3).sort((a, b) => a - b);
		const lista = posibles.map(n => (n === 0 ? 'Ninguna' : entreComillas(leer(this.cinta.slice(0, n)))));
		return this.opciones(lista, posibles.indexOf(comun));
	}

	/** Los rótulos van como datos del paso { op0, op1... } y la respuesta los usa como opciones. */
	opciones(lista, correcta) {
		const rotulos = Object.fromEntries(lista.map((r, i) => [`op${i}`, r]));
		return { rotulos, respuesta: { correcta, opciones: Object.keys(rotulos).map(op => `{${op}}`) } };
	}

	// ---- Seguir un trozo --------------------------------------------------------------

	/** Prepara la búsqueda de un trozo. Devuelve false si todavía no hay texto. */
	empezarTrozo(trozo, clave) {
		if (this.texto.length === 0) {
			this.paso('vacio');
			return false;
		}
		this.empezar('Trozo', [...trozo].map(letra => this.dato(letra)));
		this.paso(clave, { trozo: this.escrito, texto: this.original }, { activo: [this.raiz] });
		return true;
	}

	/** Sigue la rama de cada letra. Si falta alguna, lo cuenta y devuelve false. */
	seguir() {
		for (const letra of this.cinta) {
			this.contar('letras');
			const datos = { nodo: this.nombrar(), letra: entreComillas(letra.v, letra.id), trozo: this.escrito };
			const siguiente = this.rama(this.actual, letra);
			// Se pregunta lo mismo falte o no la rama: si no, la pregunta delataría la respuesta.
			const hayDuda = this.actual.hijos.length > 1;
			if (!siguiente) {
				this.paso('seguir.falta', datos, { activo: [this.actual], comparando: [letra] }, hayDuda ? { respuesta: 1 } : {});
				return false;
			}
			this.camino = [...this.camino, siguiente];
			this.paso('seguir.rama', { ...datos, siguiente: this.nombrar() }, { activo: [siguiente, letra] }, hayDuda ? { respuesta: 0 } : {});
			this.leidas++;
		}
		return true;
	}

	buscar({ trozo }) {
		if (this.empezarTrozo(trozo, 'buscar.inicio') && this.seguir()) {
			this.paso('buscar.si', { trozo: this.escrito, letras: this.leidas }, { encontrado: [this.actual] });
		}
		this.soltar();
	}

	/** Cada sufijo que pasa por el nodo del trozo es una aparición. */
	contarApariciones({ trozo }) {
		if (this.empezarTrozo(trozo, 'contar.inicio') && this.seguir()) {
			const finales = this.finalesDesde(this.actual);
			const veces = finales.length;
			const { rotulos, respuesta } = this.opcionesVeces(veces, this.actual.hijos.length);
			this.zona = this.actual;
			this.senalarApariciones(finales, this.cinta.length);
			this.paso('contar.hojas', { nodo: this.nombrar(), trozo: this.escrito, veces, posiciones: this.apariciones.posiciones, ...rotulos }, { encontrado: finales }, { respuesta });
		}
		this.soltar();
	}

	/** Entre las opciones va el error típico: contar las ramas en lugar de los sufijos. */
	opcionesVeces(veces, ramas) {
		const posibles = [...new Set([veces, ramas, veces + 1, veces - 1])].filter(n => n > 0).slice(0, 3).sort((a, b) => a - b);
		return this.opciones(posibles, posibles.indexOf(veces));
	}

	/** Un trozo es un sufijo si justo después de él se acaba el texto. */
	comprobarFinal({ trozo }) {
		if (this.empezarTrozo(trozo, 'final.inicio') && this.seguir()) {
			const datos = { nodo: this.nombrar(), trozo: this.escrito, texto: this.original };
			const fin = this.conMarca ? this.rama(this.actual, { v: MARCA }) : this.actual.posicion !== null && this.actual;
			const clave = (fin ? 'final.si' : 'final.no') + (this.conMarca ? '' : 'Sin');
			if (fin && this.conMarca) {
				this.camino = [...this.camino, fin];
			}
			this.paso(clave, { ...datos, posicion: fin ? fin.posicion : '' }, fin ? { encontrado: [fin] } : { activo: [this.actual] }, { respuesta: fin ? 0 : 1 });
		}
		this.soltar();
	}

	// ---- El trozo repetido más largo -----------------------------------------------------

	masRepetido() {
		if (this.texto.length === 0) {
			this.paso('vacio');
			return;
		}
		this.paso('repetido.inicio', { texto: this.original }, { activo: [this.raiz] });
		const candidatos = this.caminos().filter(c => c.length > 1 && this.seSeparan(c.at(-1)));
		if (candidatos.length === 0) {
			this.paso('repetido.ninguno', {}, { activo: [this.raiz] });
			return;
		}
		const lista = candidatos.map(c => this.nombrar(c));
		this.paso(this.conMarca ? 'repetido.separan' : 'repetido.separanSin', { lista, cuantos: lista.length }, { frontera: candidatos.map(c => c.at(-1)) });
		this.elegirMasLargo(candidatos);
		this.soltar();
	}

	/** ¿Pasan por aquí dos sufijos que no siguen por el mismo camino? */
	seSeparan(nodo) {
		return nodo.hijos.length + (nodo.posicion === null ? 0 : 1) > 1;
	}

	elegirMasLargo(candidatos) {
		const largo = Math.max(...candidatos.map(c => c.length));
		const mejor = candidatos.find(c => c.length === largo);
		const otros = candidatos.filter(c => c.length === largo && c !== mejor);
		const hayMasCortos = candidatos.some(c => c.length < largo);
		this.camino = mejor;
		this.zona = this.actual;
		const finales = this.finalesDesde(this.actual);
		this.senalarApariciones(finales, largo - 1);
		const datos = { trozo: this.nombrar(), posiciones: this.apariciones.posiciones, cuantos: candidatos.length, otros: otros.map(c => this.nombrar(c)), iguales: otros.length };
		this.paso(otros.length > 0 ? 'repetido.empate' : 'repetido.fin', datos, { encontrado: finales, activo: [this.actual] }, hayMasCortos ? { respuesta: 1 } : {});
	}

	senalarApariciones(finales, largo) {
		this.apariciones = { posiciones: finales.map(f => f.posicion).sort((a, b) => a - b), largo };
	}

	// ---- Consultas ------------------------------------------------------------------------

	/** Los nodos donde termina algún sufijo de los que pasan por este. */
	finalesDesde(nodo) {
		return [...(nodo.posicion === null ? [] : [nodo]), ...nodo.hijos.flatMap(h => this.finalesDesde(h))];
	}

	/** El camino desde la raíz hasta cada nodo, ella incluida. */
	caminos(camino = [this.raiz]) {
		return [camino, ...camino.at(-1).hijos.flatMap(h => this.caminos([...camino, h]))];
	}

	describir() {
		return this.texto.length === 0 ? 'Solo está la raíz: todavía no hay texto.' : `Texto: ${leer(this.texto)}. Sufijos guardados: ${this.finalesDesde(this.raiz).length}. Nodos, con la raíz: ${this.caminos().length}.`;
	}
}

export const textoDe = camino => leer(camino.slice(1).map(n => n.letra));
