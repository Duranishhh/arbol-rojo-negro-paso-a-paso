// Lo que comparten el árbol 2-3 y el 2-3-4: los nodos con varias claves, bajar
// por ellos, buscar y recorrer. Cómo se arreglan es cosa de cada uno.

import { Modelo } from '../../nucleo/modelo.js';
import { mostrar } from '../../nucleo/textos.js';
import { caminoHasta, corrienteCon } from '../multicamino/arbol-2-3/corriente.js';

/** Cómo se llama a un nodo en las frases: por sus claves. */
export const nombre = nodo => ({ texto: nodo.claves.map(c => mostrar(c.v)).join(' · ') || 'vacío', id: nodo.id });

/** Una clave que ya no está en el dibujo. */
export const quitada = clave => ({ texto: clave.v });

export const esHoja = nodo => nodo.hijos.length === 0;

export class Multicamino extends Modelo {
	crear() {
		this.raiz = null;
		this.salida = null;
	}

	/** Un nodo nuevo. Los hijos que se le dan pasan a colgar de él. */
	nuevoNodo(claves, hijos = []) {
		const nodo = { id: this.id(), claves, hijos, padre: null };
		hijos.forEach(h => { h.padre = nodo; });
		return nodo;
	}

	// ---- Bajar ----------------------------------------------------------------

	/** Baja comparando hasta dar con la clave o llegar a la hoja donde debería estar. */
	bajar(valor) {
		const camino = [];
		let nodo = this.raiz;
		for (;;) {
			const { i, esta } = this.mirar(nodo, valor);
			if (esta || esHoja(nodo)) {
				return { nodo, i, esta, camino };
			}
			this.contarRama(valor, nodo, i, camino);
			camino.push(nodo);
			nodo = nodo.hijos[i];
		}
	}

	/** i es la posición de la clave en el nodo o, si no está, el hijo por el que seguir. */
	mirar(nodo, valor) {
		const i = nodo.claves.filter(c => c.v < valor).length;
		this.contar('visitas');
		this.contar('comparaciones', Math.min(i + 1, nodo.claves.length));
		return { i, esta: nodo.claves[i]?.v === valor };
	}

	contarRama(valor, nodo, i, camino = []) {
		const [anterior, siguiente] = [nodo.claves[i - 1], nodo.claves[i]];
		const cual = !anterior ? 'izq' : !siguiente ? 'der' : 'medio';
		const opciones = nodo.claves.slice(1).map((_, k) => `Entre {c${k}} y {c${k + 1}}`);
		this.paso(`bajar.${cual}`, { valor, nodo: nombre(nodo), anterior, siguiente, ...numeradas(nodo.claves) },
			{ visitado: camino, comparando: [anterior, siguiente], activo: [`${nodo.id}.h${i}`] },
			{ respuesta: { correcta: i, opciones: ['A la izquierda de {c0}', ...opciones, `A la derecha de {c${nodo.claves.length - 1}}`] } });
	}

	// ---- Buscar y recorrer ----------------------------------------------------

	buscar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, nodo, camino);
			return;
		}
		const camino2 = caminoHasta(corrienteCon(this.enOrden()), valor);
		this.paso('buscar.si', { clave: nodo.claves[i], visitas: this.cuenta.visitas, corriente: camino2.length },
			{ visitado: [...camino, ...camino2.slice(0, -1)], encontrado: [nodo.claves[i], camino2.at(-1)] });
	}

	noEsta(valor, hoja, camino) {
		this.paso('buscar.no', { valor, hoja: nombre(hoja), visitas: this.cuenta.visitas }, { visitado: camino, activo: [hoja] });
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		this.visitar(this.raiz, []);
		this.paso('recorrer.fin');
		this.salida = null;
	}

	/** Alterna hijo, clave, hijo, clave... Una hoja sale entera. vistas son las hojas que ya han salido. */
	visitar(nodo, vistas) {
		this.contar('visitas');
		if (esHoja(nodo)) {
			nodo.claves.forEach(c => this.sacar(c));
			this.paso('recorrer.hoja', { hoja: nombre(nodo) }, { visitado: vistas, activo: [nodo] });
			vistas.push(nodo);
			return;
		}
		nodo.hijos.forEach((hijo, i) => {
			this.visitar(hijo, vistas);
			const clave = nodo.claves[i];
			if (clave) {
				this.sacar(clave);
				this.paso('recorrer.separa', { clave }, { visitado: vistas, activo: [clave] });
			}
		});
	}

	/** Una copia de la clave nace sobre ella y viaja hasta la salida. */
	sacar(clave) {
		this.salida.push({ id: `s${clave.id}`, v: clave.v, desde: `/${clave.id}` });
	}

	vaciar() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.raiz = null;
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	nodos(nodo = this.raiz) {
		return nodo ? [nodo, ...nodo.hijos.flatMap(h => this.nodos(h))] : [];
	}

	/** Las claves de menor a mayor, como datos. */
	enOrden(nodo = this.raiz) {
		if (!nodo) {
			return [];
		}
		return esHoja(nodo) ? [...nodo.claves] : nodo.hijos.flatMap((h, i) => [...this.enOrden(h), ...nodo.claves.slice(i, i + 1)]);
	}

	valores() {
		return this.enOrden().map(c => c.v);
	}

	altura() {
		let niveles = 0;
		for (let n = this.raiz; n; n = n.hijos[0]) {
			niveles++;
		}
		return niveles;
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío.';
		}
		const decir = n => enumerar(n.claves.map(c => mostrar(c.v))) + (esHoja(n) ? '' : ` (${n.hijos.map(decir).join('; ')})`);
		return `Raíz ${decir(this.raiz)}.`;
	}
}

/** «10», «10 y 30», «10, 30 y 60». */
function enumerar(claves) {
	const ultima = claves.at(-1) ?? 'sin claves';
	return claves.length > 1 ? `${claves.slice(0, -1).join(', ')} y ${ultima}` : ultima;
}

/** { c0, c1, ... } para nombrar las claves en las opciones de una pregunta. */
export function numeradas(claves) {
	return Object.fromEntries(claves.map((c, k) => [`c${k}`, c]));
}

// ---- Reglas ---------------------------------------------------------------------

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

export const reglaOrden = {
	texto: 'Leídas de izquierda a derecha, las claves salen en orden.',
	revisar: m => ninguno(m.enOrden().filter((c, i, todas) => i > 0 && todas[i - 1].v >= c.v))
};

export const reglaHojas = {
	texto: 'Todas las hojas están al mismo nivel.',
	revisar: m => {
		const nivel = n => (n.padre ? 1 + nivel(n.padre) : 1);
		return ninguno(m.nodos().filter(n => esHoja(n) && nivel(n) !== m.altura()));
	}
};

export const reglaClaves = texto => ({
	texto,
	revisar: m => ninguno(m.nodos().filter(n => n.claves.length < 1 || n.claves.length > m.maximo || (!esHoja(n) && n.hijos.length !== n.claves.length + 1)))
});
