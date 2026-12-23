import { Multicamino, esHoja, nombre, numeradas, quitada } from '../../_comun/multicamino.js';

export const MAXIMO_CLAVES = 24;

/**
 * Árbol 2-3: cada nodo tiene una clave y dos hijos, o dos claves y tres hijos.
 *
 * Todo se arregla de abajo arriba. Al insertar, un nodo puede tener una clave de
 * más por un momento; al eliminar, puede quedarse sin ninguna: es un hueco.
 */
export class Arbol23 extends Multicamino {
	/** Cuántas claves caben en un nodo. */
	get maximo() {
		return 2;
	}

	get tope() {
		return MAXIMO_CLAVES;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const clave = this.dato(valor);
		if (!this.admite(clave)) {
			return;
		}
		const { nodo: hoja, i, esta } = this.bajar(valor);
		if (esta) {
			this.paso('insertar.repetida', { clave: hoja.claves[i] }, { encontrado: [hoja.claves[i]] });
			return;
		}
		const antes = nombre(hoja);
		this.encajar(hoja, i, clave);
		if (hoja.claves.length <= this.maximo) {
			this.paso('insertar.cabe', { clave, hoja: antes }, { nuevo: [clave] }, { respuesta: 0 });
			return;
		}
		this.paso('insertar.desborda', { clave, hoja: antes }, { activo: [clave], error: [hoja] }, { respuesta: 1 });
		this.dividir(hoja, clave);
		this.paso('insertar.fin', { clave, divisiones: this.cuenta.divisiones }, { encontrado: [clave] });
	}

	/** Falso si no cabe en el dibujo o si, con el árbol vacío, ya ha entrado como raíz. */
	admite(clave) {
		if (this.valores().length >= this.tope) {
			this.paso('lleno', { maximo: this.tope });
			return false;
		}
		if (!this.raiz) {
			this.raiz = this.nuevoNodo([]);
			this.encajar(this.raiz, 0, clave);
			this.paso('insertar.primera', { clave }, { nuevo: [clave] });
			return false;
		}
		return true;
	}

	/** Parte el nodo y, si con ello su padre se pasa de claves, también el padre. nueva es la clave que sobra. */
	dividir(nodo, nueva) {
		while (nodo.claves.length > this.maximo) {
			const { padre } = nodo;
			this.contarDivision(nodo, nueva);
			const { mediana, mitad } = this.partir(nodo, this.centro(nodo));
			if (!padre) {
				this.estrenarRaiz(mediana, nodo, mitad);
				this.paso('dividir.raiz', { mediana }, { activo: [mediana], nuevo: [mitad] }, { respuesta: 0 });
				return;
			}
			const antes = nombre(padre);
			this.encajar(padre, padre.hijos.indexOf(nodo), mediana, mitad);
			const cabe = padre.claves.length <= this.maximo;
			this.paso(cabe ? 'dividir.sube' : 'dividir.sigue', { mediana, padre: antes, izquierda: nombre(nodo), derecha: nombre(mitad) },
				{ activo: [mediana], nuevo: [mitad], error: cabe ? [] : [padre] }, { respuesta: cabe ? 0 : 1 });
			nodo = padre;
			nueva = mediana;
		}
	}

	contarDivision(nodo, nueva) {
		const centro = this.centro(nodo);
		const mediana = nodo.claves[centro];
		const marcas = { error: [nodo], activo: [mediana] };
		if (esHoja(nodo)) {
			this.paso('dividir.hoja', { mediana, nueva, nodo: nombre(nodo), ...numeradas(nodo.claves) }, marcas,
				{ respuesta: { correcta: centro, opciones: nodo.claves.map((_, k) => `{c${k}}`) } });
		}
		else {
			this.paso('dividir.conHijos', { mediana, nueva }, marcas);
		}
	}

	/** Qué clave sube al partir un nodo que se pasa: la del medio de las tres. */
	centro() {
		return 1;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, nodo, camino);
			return;
		}
		const hoja = esHoja(nodo) ? this.quitarDeHoja(nodo, i) : this.relevarPorSiguiente(nodo, i);
		this.revisarHoja(hoja);
	}

	quitarDeHoja(hoja, i) {
		const clave = hoja.claves[i];
		this.paso('eliminar.hoja', { clave }, { borrar: [clave] });
		this.quitar(hoja, i);
		return hoja;
	}

	/** Una clave que separa ramas se cambia por la siguiente en orden, que siempre está en una hoja. */
	relevarPorSiguiente(nodo, i) {
		const clave = nodo.claves[i];
		// Con una sola clave a la derecha, la menor y la mayor son la misma: no se pregunta.
		const hayDuda = this.enOrden(nodo.hijos[i + 1]).length > 1;
		this.paso('eliminar.interna', { clave }, { borrar: [clave] }, hayDuda ? { respuesta: 0 } : {});
		let hoja = nodo.hijos[i + 1];
		this.contar('visitas');
		while (!esHoja(hoja)) {
			this.paso('relevo.baja', { nodo: nombre(hoja) }, { borrar: [clave], activo: [`${hoja.id}.h0`] });
			hoja = hoja.hijos[0];
			this.contar('visitas');
		}
		const relevo = hoja.claves[0];
		this.paso('relevo.hoja', { relevo, clave }, { borrar: [clave], activo: [relevo] });
		this.relevar(nodo, i, hoja, 0);
		this.paso('relevo.sube', { relevo, clave: quitada(clave) }, { activo: [relevo] });
		return hoja;
	}

	/** ¿Se ha quedado vacía la hoja que acaba de perder una clave? */
	revisarHoja(hoja) {
		if (hoja.claves.length > 0) {
			this.paso('quitar.basta', { queda: nombre(hoja) }, { encontrado: [hoja] });
		}
		else if (hoja === this.raiz) {
			this.raiz = null;
			this.paso('eliminar.vacio');
		}
		else {
			this.paso('quitar.hueco', {}, { error: [hoja] });
			this.taparHueco(hoja);
		}
	}

	/** Tapa el hueco con un préstamo o uniendo dos nodos. En ese caso puede pasar al padre. */
	taparHueco(hueco) {
		while (hueco.claves.length === 0) {
			const { padre } = hueco;
			if (!padre) {
				this.quitarRaiz();
				return;
			}
			const i = padre.hijos.indexOf(hueco);
			if (this.puedePrestar(padre.hijos[i - 1])) {
				this.prestar(padre, i, i - 1);
				return;
			}
			if (this.puedePrestar(padre.hijos[i + 1])) {
				this.prestar(padre, i, i + 1);
				return;
			}
			this.fusionar(padre, i);
			hueco = padre;
		}
	}

	puedePrestar(hermano) {
		return Boolean(hermano) && hermano.claves.length > 1;
	}

	/** caso: 'prestar' si el nodo i es un hueco; otros árboles prestan por otros motivos. */
	prestar(padre, i, deQuien, caso = 'prestar', marca = 'error') {
		const [nodo, hermano] = [padre.hijos[i], padre.hijos[deQuien]];
		const izquierdo = deQuien < i;
		const presta = hermano.claves.at(izquierdo ? -1 : 0);
		this.paso(`${caso}.${izquierdo ? 'izquierda' : 'derecha'}`, { nodo: nombre(nodo), hermano: nombre(hermano), presta }, { [marca]: [nodo], activo: [presta] }, { respuesta: izquierdo ? 0 : 1 });
		const { separa, hijo } = this.girar(padre, i, deQuien);
		if (hijo) {
			this.paso(`${caso}.giraConHijo`, { presta, separa, hijo: nombre(hijo) }, { activo: [presta, separa, hijo] });
		}
		else {
			this.paso(`${caso}.gira`, { presta, separa }, { activo: [presta, separa] });
		}
	}

	fusionar(padre, i) {
		const s = Math.max(0, i - 1);
		const [hueco, hermano] = [padre.hijos[i], padre.hijos[i > 0 ? i - 1 : 1]];
		this.paso('fusion.ver', { hermano: nombre(hermano), separa: padre.claves[s] }, { error: [hueco], comparando: [hermano] }, { respuesta: 2 });
		const { separa, unido } = this.unir(padre, s);
		this.paso(esHoja(unido) ? 'fusion.une' : 'fusion.uneConHijos', { separa, unido: nombre(unido) }, { activo: [separa] });
		if (padre.claves.length > 0) {
			this.paso('padre.basta', { separa, padre: nombre(padre) }, { encontrado: [padre] });
		}
		else {
			this.paso(padre.padre ? 'padre.hueco' : 'padre.raiz', { separa }, { error: [padre] });
		}
	}

	quitarRaiz() {
		this.bajarNivel();
		this.paso('raiz.fuera', { raiz: nombre(this.raiz) }, { encontrado: [this.raiz] }, { respuesta: 0 });
	}

	// ---- Movimientos ----------------------------------------------------------
	// Cada uno cambia claves e hijos de sitio y deja los enlaces en orden. No
	// cuentan nada: el paso que lo explica es de quien los llama.

	/** Mete una clave en la posición i y, si trae un hijo, lo cuelga a su derecha. */
	encajar(nodo, i, clave, hijo) {
		nodo.claves.splice(i, 0, clave);
		if (hijo) {
			nodo.hijos.splice(i + 1, 0, hijo);
			hijo.padre = nodo;
		}
	}

	/** Deja en el nodo lo que va antes de la mediana; lo que va después pasa a un nodo nuevo. */
	partir(nodo, centro) {
		const mitad = this.nuevoNodo(nodo.claves.splice(centro + 1), nodo.hijos.splice(centro + 1));
		const mediana = nodo.claves.pop();
		this.contar('divisiones');
		return { mediana, mitad };
	}

	estrenarRaiz(mediana, izquierda, derecha) {
		this.raiz = this.nuevoNodo([], [izquierda]);
		this.encajar(this.raiz, 0, mediana, derecha);
	}

	quitar(nodo, i) {
		nodo.claves.splice(i, 1);
	}

	/** La clave k de la hoja pasa a ocupar el sitio i del nodo de arriba. */
	relevar(nodo, i, hoja, k) {
		[nodo.claves[i]] = hoja.claves.splice(k, 1);
	}

	/** Un hermano sube una clave al padre, y la que los separaba baja al nodo i. */
	girar(padre, i, deQuien) {
		const [nodo, hermano] = [padre.hijos[i], padre.hijos[deQuien]];
		const izquierdo = deQuien < i;
		const s = Math.min(i, deQuien);
		const separa = padre.claves[s];
		padre.claves[s] = izquierdo ? hermano.claves.pop() : hermano.claves.shift();
		const hijo = izquierdo ? hermano.hijos.pop() : hermano.hijos.shift();
		nodo.claves.splice(izquierdo ? 0 : nodo.claves.length, 0, separa);
		if (hijo) {
			nodo.hijos.splice(izquierdo ? 0 : nodo.hijos.length, 0, hijo);
			hijo.padre = nodo;
		}
		this.contar('prestamos');
		return { separa, hijo };
	}

	/** La clave s del padre baja y une en un solo nodo a los dos hijos que separaba. */
	unir(padre, s) {
		const [unido, otro] = [padre.hijos[s], padre.hijos[s + 1]];
		const [separa] = padre.claves.splice(s, 1);
		padre.hijos.splice(s + 1, 1);
		unido.claves.push(separa, ...otro.claves);
		unido.hijos.push(...otro.hijos);
		otro.hijos.forEach(h => { h.padre = unido; });
		this.contar('fusiones');
		return { separa, unido };
	}

	/** La raíz se ha quedado sin claves: su único hijo ocupa su sitio. */
	bajarNivel() {
		[this.raiz] = this.raiz.hijos;
		this.raiz.padre = null;
	}
}
