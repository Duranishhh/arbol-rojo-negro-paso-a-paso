import { esHoja, nombre, numeradas, quitada } from '../arbol-2-3/multicamino.js';
import { Ascendente } from './modelo.js';

/**
 * Árbol 2-3-4 que se arregla al bajar, en una sola pasada.
 *
 * Al insertar, un nodo lleno se parte antes de entrar en él. Al eliminar, un nodo
 * con una sola clave se refuerza antes de entrar. Así nunca hay que volver a subir
 * y ningún nodo llega a tener claves de más ni de menos.
 */
export class Descendente extends Ascendente {
	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const clave = this.dato(valor);
		if (!this.admite(clave)) {
			return;
		}
		let nodo = this.raiz;
		for (;;) {
			if (nodo.claves.length === this.maximo) {
				nodo = this.partirAntes(nodo, valor);
			}
			const { i, esta } = this.mirar(nodo, valor);
			if (esta) {
				this.paso(this.cuenta.divisiones ? 'abajo.repetida' : 'insertar.repetida', { clave: nodo.claves[i] }, { encontrado: [nodo.claves[i]] });
				return;
			}
			if (esHoja(nodo)) {
				const antes = nombre(nodo);
				this.encajar(nodo, i, clave);
				this.paso('abajo.entra', { clave, hoja: antes }, { nuevo: [clave] });
				return;
			}
			this.contarRama(valor, nodo, i);
			nodo = nodo.hijos[i];
		}
	}

	/** Parte un nodo lleno antes de entrar en él. Devuelve el nodo por el que se sigue. */
	partirAntes(nodo, valor) {
		const { padre } = nodo;
		const lleno = nombre(nodo);
		this.paso(padre ? 'abajo.lleno' : 'abajo.raizLlena', { nodo: lleno, mediana: nodo.claves[1], ...numeradas(nodo.claves) },
			{ frontera: [nodo], activo: [nodo.claves[1]] }, { respuesta: { correcta: 1, opciones: ['{c0}', '{c1}', '{c2}'] } });
		const { mediana, mitad } = this.partir(nodo, 1);
		if (padre) {
			const antes = nombre(padre);
			this.encajar(padre, padre.hijos.indexOf(nodo), mediana, mitad);
			this.paso('abajo.sube', { mediana, padre: antes, izquierda: nombre(nodo), derecha: nombre(mitad) }, { activo: [mediana], nuevo: [mitad] });
		}
		else {
			this.estrenarRaiz(mediana, nodo, mitad);
			this.paso('dividir.raiz', { mediana }, { activo: [mediana], nuevo: [mitad] }, { respuesta: 0 });
		}
		return valor === mediana.v ? nodo.padre : this.elegirMitad(valor, mediana, nodo, mitad);
	}

	elegirMitad(valor, mediana, izquierda, derecha) {
		const menor = valor < mediana.v;
		const elegida = menor ? izquierda : derecha;
		this.contar('comparaciones');
		this.paso(menor ? 'abajo.mitadIzq' : 'abajo.mitadDer', { valor, mediana, izquierda: nombre(izquierda), derecha: nombre(derecha) },
			{ comparando: [mediana], activo: [`${elegida.padre.id}.h${elegida.padre.hijos.indexOf(elegida)}`] }, { respuesta: menor ? 0 : 1 });
		return elegida;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.entrante = null;
		let nodo = this.raiz;
		for (;;) {
			const { i, esta } = this.mirar(nodo, valor);
			if (esHoja(nodo)) {
				this.acabarEnHoja(nodo, i, esta, valor);
				return;
			}
			if (!esta) {
				this.contarRama(valor, nodo, i);
				nodo = this.reforzar(nodo, i);
			}
			else if (this.puedePrestar(nodo.hijos[i])) {
				this.relevarPorAnterior(nodo, i);
				return;
			}
			else if (this.puedePrestar(nodo.hijos[i + 1])) {
				this.relevarPorSiguiente(nodo, i);
				return;
			}
			else {
				nodo = this.juntar(nodo, i);
			}
		}
	}

	acabarEnHoja(hoja, i, esta, valor) {
		if (!esta) {
			if (this.cuenta.prestamos || this.cuenta.fusiones) {
				this.paso('abajo.noEsta', { valor }, { activo: [hoja] });
			}
			else {
				this.noEsta(valor, hoja, []);
			}
			return;
		}
		this.quitarDeHoja(hoja, i);
		if (hoja === this.raiz) {
			this.revisarHoja(hoja);
		}
		else {
			this.paso('abajo.quita', { queda: nombre(hoja) }, { encontrado: [hoja] });
		}
	}

	/** Se asegura de que el hijo i tenga al menos dos claves antes de entrar. Devuelve dónde entrar. */
	reforzar(padre, i) {
		const nodo = padre.hijos[i];
		if (nodo.claves.length > 1) {
			return nodo;
		}
		const deQuien = [i - 1, i + 1].find(k => this.puedePrestar(padre.hijos[k]));
		if (deQuien !== undefined) {
			this.prestar(padre, i, deQuien, 'refuerzo', 'frontera');
			return nodo;
		}
		const hermano = padre.hijos[i > 0 ? i - 1 : 1];
		this.paso('refuerzo.ver', { nodo: nombre(nodo), hermano: nombre(hermano) }, { frontera: [nodo], comparando: [hermano] }, { respuesta: 2 });
		return this.unirAntes(padre, Math.max(0, i - 1), 'refuerzo.une', 'activo');
	}

	/** Los dos hijos de la clave buscada tienen una sola: se unen y ella baja en medio. */
	juntar(nodo, i) {
		const clave = nodo.claves[i];
		const [izquierda, derecha] = [nodo.hijos[i], nodo.hijos[i + 1]];
		this.paso('juntar.ver', { clave, izquierda: nombre(izquierda), derecha: nombre(derecha) }, { borrar: [clave], comparando: [izquierda, derecha] }, { respuesta: 2 });
		return this.unirAntes(nodo, i, 'juntar.une', 'borrar');
	}

	/** Une dos hijos con la clave que los separa. Si era la única de la raíz, se pierde un nivel. */
	unirAntes(padre, s, caso, marca) {
		const { separa, unido } = this.unir(padre, s);
		const raizVacia = padre.claves.length === 0;
		if (raizVacia) {
			this.bajarNivel();
		}
		this.paso(raizVacia ? `${caso}Raiz` : caso, { separa, unido: nombre(unido) }, { [marca]: [separa] });
		return unido;
	}

	relevarPorAnterior(nodo, i) {
		this.relevarBajando(nodo, i, { hijo: i, caso: 'anterior', ultimo: true });
	}

	relevarPorSiguiente(nodo, i) {
		this.relevarBajando(nodo, i, { hijo: i + 1, caso: 'siguiente', ultimo: false });
	}

	/** Baja por el borde de una rama, reforzando, hasta la clave que ocupará el sitio i del nodo. */
	relevarBajando(nodo, i, { hijo, caso, ultimo }) {
		const clave = nodo.claves[i];
		this.paso(`${caso}.ver`, { clave, izquierda: nombre(nodo.hijos[i]), derecha: nombre(nodo.hijos[i + 1]) },
			{ borrar: [clave], activo: [nodo.hijos[hijo]] }, { respuesta: ultimo ? 0 : 1 });
		let hoja = nodo.hijos[hijo];
		this.contar('visitas');
		while (!esHoja(hoja)) {
			const k = ultimo ? hoja.hijos.length - 1 : 0;
			this.paso(`${caso}.baja`, { nodo: nombre(hoja) }, { borrar: [clave], activo: [`${hoja.id}.h${k}`] });
			hoja = this.reforzar(hoja, k);
			this.contar('visitas');
		}
		const k = ultimo ? hoja.claves.length - 1 : 0;
		const relevo = hoja.claves[k];
		this.paso(`${caso}.hoja`, { relevo, clave }, { borrar: [clave], activo: [relevo] });
		this.relevar(nodo, i, hoja, k);
		this.paso('abajo.releva', { relevo, clave: quitada(clave), queda: nombre(hoja) }, { activo: [relevo] });
	}
}
