// Clase base de todas las estructuras.
//
// Un modelo es lógica pura: guarda su estado en campos normales y cuenta lo que
// hace llamando a paso(). No sabe nada de dibujo ni de la página.
//
// Regla importante: el estado se copia con structuredClone, así que los nodos
// deben ser objetos sencillos ({ id, v, sig }), nunca instancias de clases.

import { sortear } from './azar.js';

const MAX_PASOS = 4000;

export class Modelo {
	constructor() {
		// El grabador lo pone la sesión. No forma parte del estado.
		Object.defineProperty(this, 'grabador', { value: null, writable: true, enumerable: false });
		this.siguienteId = 1;
		this.semilla = 1;
		this.cuenta = {};
	}

	/** Estado inicial. Recibe los parámetros elegidos (capacidad, orden...). */
	crear(_parametros) {}

	/** La estructura contada en una frase, para lectores de pantalla y pruebas. */
	describir() {
		return '';
	}

	// ---- Identidad ------------------------------------------------------------

	id(prefijo = 'n') {
		return prefijo + this.siguienteId++;
	}

	/**
	 * Un valor con identidad propia. Al cambiarlo de casilla se ve viajar,
	 * porque el dibujo lo reconoce por su id.
	 */
	dato(v) {
		return { id: this.id('d'), v };
	}

	/** Copia de un dato: nace encima del original y se separa de él. */
	copia(dato) {
		return { id: this.id('d'), v: dato.v, desde: dato.id };
	}

	// ---- Azar repetible -------------------------------------------------------

	/** Entero al azar entre 0 y n - 1. */
	azar(n) {
		const [semilla, valor] = sortear(this.semilla);
		this.semilla = semilla;
		return Math.floor(valor * n);
	}

	// ---- Narración ------------------------------------------------------------

	/** Suma trabajo a un contador: comparaciones, movimientos, enlaces... */
	contar(que, n = 1) {
		this.cuenta[que] = (this.cuenta[que] || 0) + n;
	}

	/**
	 * Cuenta un paso. Es lo único que el alumno ve.
	 *
	 * @param {string} clave  Entrada de textos.js que explica el paso.
	 * @param {object} datos  Valores para los huecos {así} del texto.
	 * @param {object} marcas Qué se señala: { activo: [nodo], comparando: [a, b] }.
	 * @param {object} extra  { respuesta } si antes de este paso se puede predecir.
	 */
	paso(clave, datos = {}, marcas = {}, extra = {}) {
		if (!this.grabador) {
			return;
		}
		if (this.grabador.pasos >= MAX_PASOS) {
			throw new Error(`Más de ${MAX_PASOS} pasos en una operación (último: ${clave})`);
		}
		this.grabador.pasos++;
		this.grabador.alPaso(clave, datos, marcas, extra);
	}

	// ---- Estado ---------------------------------------------------------------

	/** Copia completa e independiente del estado. */
	fotografiar() {
		return structuredClone({ ...this });
	}

	/** Vuelve a un estado fotografiado. */
	restaurar(foto) {
		for (const campo of Object.keys(this)) {
			delete this[campo];
		}
		Object.assign(this, structuredClone(foto));
	}
}
