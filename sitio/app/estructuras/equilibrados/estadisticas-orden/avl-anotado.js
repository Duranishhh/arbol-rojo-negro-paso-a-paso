// Un AVL en el que cada nodo lleva, además, una nota sobre su rama entera: cuántos
// nodos tiene, hasta dónde llega... Lo comparten el árbol con posiciones y el de
// intervalos; cada uno dice qué anota.
//
// La nota de un nodo sale de él mismo y de las de sus dos hijos. Por eso basta con
// rehacerla en el camino que ha cambiado y en los dos nodos de cada giro.

import { ArbolBusqueda } from '../../_comun/arbol.js';
import { mostrar } from '../../../nucleo/textos.js';

const NOMBRE = { izq: 'izquierda', der: 'derecha' };

const alto = n => (n ? n.alto : 0);

/** Niveles de la derecha menos niveles de la izquierda. */
const inclinacion = n => alto(n.der) - alto(n.izq);

export class AvlAnotado extends ArbolBusqueda {
	// ---- Lo que pone cada árbol -----------------------------------------------

	/** La nota de n, calculada con sus hijos. */
	calcular(_n) {
		throw new Error('Cada árbol dice qué anota');
	}

	/** Los números que se leen para calcularla, con el nombre que usan los textos. */
	numeros(_n) {
		return {};
	}

	/** Clave del texto que cuenta la nota de n. Un árbol puede contar aparte la de las hojas. */
	claveDeNota(clave, _n) {
		return clave;
	}

	/** Pregunta para la nota del que baja en un giro, o nada si no hay qué predecir. */
	predecirNota(_n, _antes) {
		return {};
	}

	/** Pasa a n lo que guarda otro nodo. */
	copiarEn(n, otro) {
		n.v = otro.v;
	}

	/** Se ha quitado un nodo que colgaba de n: hay que rehacer las notas hacia arriba. */
	rehacerNotas(_n, _copiado) {}

	// ---- Eliminar -------------------------------------------------------------

	/** Quita el dato de n. Con dos hijos, el que se va es el nodo de su relevo. */
	sacar(n) {
		const copiado = n.izq && n.der ? n : null;
		const sobra = copiado ? this.relevar(n) : n;
		if (!copiado) {
			this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
		}
		const { padre } = sobra;
		this.desenganchar(sobra, copiado);
		if (padre) {
			this.rehacerNotas(padre, copiado);
			this.equilibrar(padre);
		}
	}

	/** Copia en n el mayor de los menores y devuelve el nodo que ahora sobra. */
	relevar(n) {
		this.paso('eliminar.dosHijos', { nodo: n }, { borrar: [n] });
		let relevo = n.izq;
		while (relevo.der) {
			relevo = relevo.der;
		}
		this.paso('eliminar.relevo', { nodo: n, relevo }, { borrar: [n], activo: [relevo] });
		const viejo = n.v;
		this.copiarEn(n, relevo);
		this.paso('eliminar.copia', { valor: relevo, viejo }, { nuevo: [n], borrar: [relevo] });
		return relevo;
	}

	/** n tiene como mucho un hijo, que ocupa su sitio. */
	desenganchar(n, copiado) {
		const hijo = n.izq || n.der;
		this.enganchar(n.padre, this.ladoDe(n), hijo);
		this.tamano--;
		const clave = hijo ? 'eliminar.unHijo' : n.padre ? 'eliminar.hoja' : 'eliminar.vacio';
		this.paso(clave, { quien: copiado ? `el ${n.v} de abajo` : n.v, hijo }, { activo: [hijo || n.padre] });
	}

	// ---- Equilibrar -----------------------------------------------------------

	/** Sube desde n hasta la raíz y gira donde una rama le saque dos niveles a la otra. */
	equilibrar(n) {
		let arreglos = 0;
		while (n) {
			this.medir(n);
			if (Math.abs(inclinacion(n)) > 1) {
				n = this.arreglar(n);
				arreglos++;
			}
			n = n.padre;
		}
		if (arreglos === 0) {
			this.paso('equilibrio.bien');
		}
	}

	medir(n) {
		n.alto = 1 + Math.max(alto(n.izq), alto(n.der));
	}

	/** Devuelve el nodo que queda arriba. */
	arreglar(n) {
		const largo = inclinacion(n) < 0 ? 'izq' : 'der';
		const corto = largo === 'izq' ? 'der' : 'izq';
		const hijo = n[largo];
		// La rama larga hace un codo si el hijo se inclina hacia el lado contrario.
		const codo = alto(hijo[corto]) > alto(hijo[largo]);
		this.paso(codo ? 'caso.codo' : 'caso.recto', { nodo: n, hijo, lado: NOMBRE[largo], largo: alto(hijo), corto: alto(n[corto]) },
			{ error: [n], activo: [hijo] });
		if (codo) {
			this.girar(hijo, largo === 'izq', false);
		}
		return this.girar(n, largo === 'der', true);
	}

	/**
	 * Gira sobre n y rehace las dos notas que cambian: la del que sube, que hereda la
	 * de n porque pasa a encabezar la misma rama, y la de n.
	 */
	girar(n, haciaIzquierda, preguntar) {
		const antes = n.nota;
		const suya = (haciaIzquierda ? n.der : n.izq).nota;
		const sube = this.rotar(n, haciaIzquierda);
		const medio = haciaIzquierda ? n.der : n.izq;
		this.medir(n);
		this.medir(sube);
		n.nota = null;
		sube.nota = null;
		this.paso(medio ? 'giro.medio' : 'giro', { sube, baja: n, medio, lado: NOMBRE[haciaIzquierda ? 'izq' : 'der'] }, { activo: [sube, n] });

		sube.nota = antes;
		this.contar('notas');
		this.paso('giro.sube', { sube, baja: n, antes, suya }, { activo: [sube] }, preguntar && antes !== suya ? { respuesta: 0 } : {});

		n.nota = this.calcular(n);
		this.contar('notas');
		this.paso(this.claveDeNota('giro.baja', n), { baja: n, nota: n.nota, antes, ...this.numeros(n) }, { activo: [n] }, preguntar ? this.predecirNota(n, antes) : {});
		return sube;
	}

	// ---- Piezas ---------------------------------------------------------------

	/** n, su padre, el padre de este... hasta la raíz. */
	haciaLaRaiz(n) {
		return n ? [n, ...this.haciaLaRaiz(n.padre)] : [];
	}

	/** Opciones numéricas distintas, barajadas, con la correcta entre ellas. */
	opciones(correcta, ...otras) {
		const distintas = [...new Set([correcta, ...otras])];
		for (let i = distintas.length - 1; i > 0; i--) {
			const j = this.azar(i + 1);
			[distintas[i], distintas[j]] = [distintas[j], distintas[i]];
		}
		return { correcta: distintas.indexOf(correcta), opciones: distintas.map(mostrar) };
	}
}

// ---- Piezas para index.js y textos.js -----------------------------------------

/** Regla que tienen que cumplir todos los nodos. */
export const cadaNodo = cumple => m => {
	const mal = m.nodos().filter(n => !cumple(n, m));
	return mal.length === 0 || mal;
};

export const reglaEquilibrio = {
	texto: 'En cada nodo, una rama tiene como mucho un nivel más que la otra.',
	revisar: cadaNodo((n, m) => Math.abs(m.altura(n.der) - m.altura(n.izq)) <= 1)
};

const INCLINADO = '{nodo} se inclina demasiado: su rama {lado} tiene {largo} niveles y la otra, {corto}.';
const PORQUE_AVL = 'Este árbol es un AVL: en cuanto una rama le saca dos niveles a la otra, gira. Así nunca se vuelve una lista, y cualquier bajada es corta.';

export const textosAvlAnotado = {
	'equilibrio.bien': { t: 'De vuelta a la raíz, ninguna rama le saca dos niveles a su vecina: no hay que girar.', porque: PORQUE_AVL },
	'caso.recto': { t: `${INCLINADO} Por ese mismo lado se llega hasta el fondo: basta un giro.`, caso: 'Un giro', porque: PORQUE_AVL },
	'caso.codo': { t: `${INCLINADO} Al fondo solo se llega torciendo en {hijo} hacia el otro lado: harán falta dos giros.`, caso: 'Dos giros', porque: PORQUE_AVL },
	'eliminar.elegido': { t: 'Encontrado: {nodo}. Como no tiene dos hijos, se puede quitar directamente.' },
	'eliminar.copia': { t: '{valor} se copia en el sitio de {viejo}. Ahora sobra el {valor} de abajo, y ese es el nodo que se quita.', caso: 'Dos hijos' },
	'eliminar.hoja': { t: 'Se quita {quien}, que no tenía hijos.' },
	'eliminar.unHijo': { t: 'Se quita {quien}, y su único hijo, {hijo}, ocupa el sitio.' },
	'eliminar.vacio': { t: 'Se quita {quien}, que era el único nodo: el árbol queda vacío.' }
};
