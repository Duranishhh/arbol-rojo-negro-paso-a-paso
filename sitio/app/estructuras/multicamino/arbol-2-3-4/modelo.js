import { Arbol23 } from '../arbol-2-3/modelo.js';
import { abrir, leerCambio, resumir } from './rojo-negro.js';

export const MAXIMO_CLAVES = 20;

/**
 * Árbol 2-3-4 que se arregla de abajo arriba, igual que el 2-3 pero con hasta
 * tres claves por nodo.
 *
 * Cada clave lleva además un color: en cada nodo hay una negra y las demás son
 * rojas. Al 2-3-4 le da igual; sirve para dibujar a su lado el rojo-negro
 * equivalente, que al insertar hace exactamente los mismos cambios.
 */
export class Ascendente extends Arbol23 {
	crear() {
		super.crear();
		// Última clave que ha llegado a un nodo durante una inserción.
		this.entrante = null;
		this.colores = {};
		this.cambio = null;
	}

	get maximo() {
		return 3;
	}

	get tope() {
		return MAXIMO_CLAVES;
	}

	/** De las cuatro sube la que estaba en el medio antes de llegar la última: es la negra. */
	centro(nodo) {
		return nodo.claves.findIndex(c => !c.rojo);
	}

	eliminar(args) {
		this.entrante = null;
		super.eliminar(args);
	}

	/** Antes de contar un paso se anota qué ha cambiado en el rojo-negro. */
	paso(...args) {
		const ahora = resumir(this.rojoNegro());
		this.cambio = leerCambio(this.colores, ahora, this.entrante);
		this.colores = ahora;
		super.paso(...args);
	}

	rojoNegro() {
		return abrir(this.raiz, this.entrante);
	}

	// ---- Colores --------------------------------------------------------------
	// Cada movimiento del 2-3-4 deja un negro en cada nodo que toca.

	pintar(nodo) {
		const { claves } = nodo;
		if (claves.length === 3) {
			claves.forEach((c, i) => { c.rojo = i !== 1; });
		}
		else if (claves.length > 0 && claves.every(c => c.rojo)) {
			// Manda la que ya estaba, no la recién llegada.
			(claves.find(c => c.id !== this.entrante) ?? claves[0]).rojo = false;
		}
	}

	encajar(nodo, i, clave, hijo) {
		super.encajar(nodo, i, clave, hijo);
		clave.rojo = true;
		this.entrante = clave.id;
		if (nodo.claves.length <= this.maximo) {
			this.pintar(nodo);
		}
	}

	partir(nodo, centro) {
		const partes = super.partir(nodo, centro);
		this.pintar(nodo);
		this.pintar(partes.mitad);
		return partes;
	}

	quitar(nodo, i) {
		super.quitar(nodo, i);
		this.pintar(nodo);
	}

	/** Quien ocupa el sitio de otra se queda también con su color. */
	relevar(nodo, i, hoja, k) {
		const { rojo } = nodo.claves[i];
		super.relevar(nodo, i, hoja, k);
		nodo.claves[i].rojo = rojo;
		this.pintar(hoja);
	}

	girar(padre, i, deQuien) {
		const s = Math.min(i, deQuien);
		const { rojo } = padre.claves[s];
		const giro = super.girar(padre, i, deQuien);
		padre.claves[s].rojo = rojo;
		giro.separa.rojo = true;
		this.pintar(padre.hijos[i]);
		this.pintar(padre.hijos[deQuien]);
		return giro;
	}

	unir(padre, s) {
		const union = super.unir(padre, s);
		union.unido.claves.forEach(c => { c.rojo = c !== union.separa; });
		this.pintar(padre);
		return union;
	}
}
