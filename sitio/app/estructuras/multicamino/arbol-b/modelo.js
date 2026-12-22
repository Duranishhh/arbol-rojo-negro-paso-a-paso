import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO_CLAVES = 24;

/** Cómo se llama a un nodo en las frases: por sus claves. */
const nombre = nodo => ({ texto: nodo.claves.map(c => mostrar(c.v)).join(' · ') || 'vacío', id: nodo.id });

/** Una clave que ya no está en el dibujo. */
const quitada = clave => ({ texto: mostrar(clave.v) });

/**
 * Árbol B de orden m: cada nodo tiene, como mucho, m hijos y m − 1 claves.
 *
 * Los nodos no guardan a su padre, igual que en un disco: al bajar se anota el
 * camino y por él se vuelve a subir cuando hay que dividir o fusionar.
 */
export class ArbolB extends Modelo {
	crear({ orden = 5 }) {
		this.orden = orden;
		this.raiz = null;
		// Qué nodo ocupa cada página del disco; null si está libre.
		this.paginas = [];
		this.salida = null;
	}

	get maximo() {
		return this.orden - 1;
	}

	/** Mínimo de claves de cualquier nodo que no sea la raíz. */
	get minimo() {
		return Math.ceil(this.orden / 2) - 1;
	}

	leFaltan(nodo) {
		return nodo !== this.raiz && nodo.claves.length < this.minimo;
	}

	// ---- Bajar ----------------------------------------------------------------

	/**
	 * Baja leyendo nodos hasta encontrar la clave o llegar a la hoja donde debería
	 * estar. i es su posición en el nodo; camino, los nodos de encima.
	 */
	bajar(valor) {
		const camino = [];
		let nodo = this.raiz;
		for (;;) {
			this.contar('lecturas');
			const i = nodo.claves.filter(c => c.v < valor).length;
			const esta = nodo.claves[i]?.v === valor;
			if (esta || nodo.hijos.length === 0) {
				return { nodo, i, esta, camino };
			}
			camino.push(nodo);
			this.contarRama(valor, nodo, i, camino);
			nodo = nodo.hijos[i];
		}
	}

	contarRama(valor, nodo, i, camino) {
		const [anterior, siguiente] = [nodo.claves[i - 1], nodo.claves[i]];
		const cual = !anterior ? 'primero' : !siguiente ? 'ultimo' : 'medio';
		const ultima = nodo.claves.length - 1;
		const opciones = ['Antes de {c0}', ...nodo.claves.slice(1).map((_, k) => `Entre {c${k}} y {c${k + 1}}`), `Después de {c${ultima}}`];
		this.paso(`bajar.${cual}`, { valor, nodo: nombre(nodo), anterior, siguiente, ...numeradas(nodo.claves) },
			{ visitado: camino, comparando: [anterior, siguiente], activo: [`${nodo.id}.h${i}`] }, { respuesta: { correcta: i, opciones } });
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
		const clave = nodo.claves[i];
		const niveles = Math.ceil(Math.log2(this.valores().length + 1));
		this.paso('buscar.si', { clave, nodo: nombre(nodo), lecturas: this.cuenta.lecturas, niveles }, { visitado: [...camino, nodo], encontrado: [clave] });
	}

	noEsta(valor, hoja, camino) {
		this.paso('buscar.no', { valor, hoja: nombre(hoja), lecturas: this.cuenta.lecturas }, { visitado: camino, activo: [hoja] });
	}

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		this.visitar(this.raiz, []);
		this.paso('recorrer.fin', { lecturas: this.cuenta.lecturas });
		this.salida = null;
	}

	/** Alterna hijo, clave, hijo, clave... Una hoja sale entera. vistas son las hojas que ya han salido. */
	visitar(nodo, vistas) {
		this.contar('lecturas');
		if (nodo.hijos.length === 0) {
			nodo.claves.forEach(c => this.sacar(c));
			this.paso('recorrer.hoja', { hoja: nombre(nodo) }, { visitado: vistas, activo: [nodo] });
			vistas.push(nodo);
			return;
		}
		this.paso('recorrer.entra', { nodo: nombre(nodo), primera: nodo.claves[0] }, { visitado: vistas, activo: [nodo] });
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
		this.raiz = null;
		this.paginas.fill(null);
		this.paso('vaciar');
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.valores().length >= MAXIMO_CLAVES) {
			this.paso('lleno', { maximo: MAXIMO_CLAVES });
			return;
		}
		const clave = this.dato(valor);
		if (!this.raiz) {
			this.raiz = this.nuevoNodo([clave]);
			this.paso('insertar.primera', { clave }, { nuevo: [clave] });
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (esta) {
			this.paso('insertar.repetida', { clave: nodo.claves[i] }, { visitado: camino, encontrado: [nodo.claves[i]] });
			return;
		}
		const hoja = nombre(nodo);
		nodo.claves.splice(i, 0, clave);
		const n = nodo.claves.length;
		if (n <= this.maximo) {
			this.paso('insertar.cabe', { clave, hoja, maximo: this.maximo }, { nuevo: [clave] }, { respuesta: 0 });
			return;
		}
		this.paso('insertar.desborda', { clave, hoja, n, maximo: this.maximo }, { nuevo: [clave], error: [nodo] }, { respuesta: 1 });
		this.dividir(nodo, camino);
		this.paso('insertar.fin', { clave, divisiones: this.cuenta.divisiones }, { encontrado: [clave] });
	}

	/** Divide el nodo y, si su padre se pasa del máximo, también el padre. */
	dividir(nodo, camino) {
		while (nodo.claves.length > this.maximo) {
			const n = nodo.claves.length;
			const centro = (n - 1) >> 1;
			const mediana = nodo.claves[centro];
			this.paso(n % 2 ? 'dividir.mediana' : 'dividir.dosCentros', { mediana, nodo: nombre(nodo), n, ...numeradas(nodo.claves) },
				{ error: [nodo], activo: [mediana] }, { respuesta: { correcta: centro, opciones: nodo.claves.map((_, k) => `{c${k}}`) } });
			const mitad = this.nuevoNodo(nodo.claves.splice(centro + 1), nodo.hijos.splice(centro + 1));
			nodo.claves.pop();
			this.contar('divisiones');
			nodo = this.subir(mediana, nodo, mitad, camino.pop());
		}
	}

	/** Cuelga la mitad nueva del padre, separada por la mediana. Devuelve el padre. */
	subir(mediana, nodo, mitad, padre) {
		if (!padre) {
			this.raiz = this.nuevoNodo([mediana], [nodo, mitad]);
			this.paso('dividir.raiz', { mediana }, { activo: [mediana], nuevo: [mitad] }, { respuesta: 0 });
			return this.raiz;
		}
		const antes = nombre(padre);
		const i = padre.hijos.indexOf(nodo);
		padre.claves.splice(i, 0, mediana);
		padre.hijos.splice(i + 1, 0, mitad);
		const cabe = padre.claves.length <= this.maximo;
		this.paso(cabe ? 'dividir.sube' : 'dividir.sigue', { mediana, padre: antes, izquierda: nombre(nodo), derecha: nombre(mitad), maximo: this.maximo },
			{ activo: [mediana], nuevo: [mitad], error: cabe ? [] : [padre] }, { respuesta: cabe ? 0 : 1 });
		return padre;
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
		const hoja = nodo.hijos.length > 0 ? this.sustituir(nodo, i, camino) : this.quitar(nodo, i);
		if (this.raiz && this.leFaltan(hoja)) {
			this.arreglar(hoja, camino);
			this.paso('eliminar.fin', { valor });
		}
	}

	/** Quita una clave de una hoja y cuenta cómo queda. */
	quitar(hoja, i) {
		const clave = hoja.claves[i];
		this.paso('eliminar.hoja', { clave }, { borrar: [clave] });
		hoja.claves.splice(i, 1);
		if (hoja !== this.raiz) {
			this.contarFalta('quitar', hoja, { clave: quitada(clave) });
		}
		else if (hoja.claves.length > 0) {
			this.paso('quitar.raiz', { clave: quitada(clave) }, { activo: [hoja] });
		}
		else {
			this.liberar(hoja);
			this.raiz = null;
			this.paso('eliminar.vacio', { clave: quitada(clave) });
		}
		return hoja;
	}

	/** La clave de un nodo con hijos se cambia por la mayor de su rama izquierda. */
	sustituir(nodo, i, camino) {
		const clave = nodo.claves[i];
		this.paso('eliminar.interna', { clave }, { visitado: camino, borrar: [clave] }, { respuesta: 0 });
		camino.push(nodo);
		let hoja = nodo.hijos[i];
		this.contar('lecturas');
		while (hoja.hijos.length > 0) {
			camino.push(hoja);
			this.paso('relevo.baja', { nodo: nombre(hoja) }, { borrar: [clave], activo: [`${hoja.id}.h${hoja.hijos.length - 1}`] });
			hoja = hoja.hijos.at(-1);
			this.contar('lecturas');
		}
		const relevo = hoja.claves.at(-1);
		this.paso('relevo.hoja', { relevo, hoja: nombre(hoja), clave }, { borrar: [clave], activo: [relevo] });
		hoja.claves.pop();
		nodo.claves[i] = relevo;
		this.paso('relevo.sube', { relevo, clave: quitada(clave) }, { activo: [relevo] });
		this.contarFalta('relevo', hoja, { relevo });
		return hoja;
	}

	/** ¿Le quedan claves suficientes a la hoja que acaba de perder una? */
	contarFalta(caso, hoja, datos) {
		const falta = this.leFaltan(hoja);
		this.paso(`${caso}.${falta ? 'falta' : 'basta'}`, { ...datos, n: hoja.claves.length, minimo: this.minimo },
			{ [falta ? 'error' : 'activo']: [hoja] }, { respuesta: falta ? 1 : 0 });
	}

	/** Repone la clave que falta con un préstamo o fusionando, subiendo si hace falta. */
	arreglar(nodo, camino) {
		while (this.leFaltan(nodo)) {
			const padre = camino.pop();
			const i = padre.hijos.indexOf(nodo);
			if (this.puedePrestar(padre.hijos[i - 1])) {
				this.prestarDeIzquierda(padre, i);
				return;
			}
			if (this.puedePrestar(padre.hijos[i + 1])) {
				this.prestarDeDerecha(padre, i);
				return;
			}
			nodo = this.fusionar(padre, i);
		}
	}

	/** Hay que leer al hermano para saberlo. */
	puedePrestar(hermano) {
		if (!hermano) {
			return false;
		}
		this.contar('lecturas');
		return hermano.claves.length > this.minimo;
	}

	prestarDeIzquierda(padre, i) {
		const [hermano, nodo] = [padre.hijos[i - 1], padre.hijos[i]];
		const presta = hermano.claves.at(-1);
		const separa = padre.claves[i - 1];
		this.paso('prestar.izquierda', { nodo: nombre(nodo), hermano: nombre(hermano), presta, minimo: this.minimo }, { error: [nodo], activo: [presta] }, { respuesta: 0 });
		hermano.claves.pop();
		padre.claves[i - 1] = presta;
		nodo.claves.unshift(separa);
		const hijo = hermano.hijos.pop();
		if (hijo) {
			nodo.hijos.unshift(hijo);
		}
		this.contarGiro(presta, separa, hijo);
	}

	prestarDeDerecha(padre, i) {
		const [nodo, hermano] = [padre.hijos[i], padre.hijos[i + 1]];
		const presta = hermano.claves[0];
		const separa = padre.claves[i];
		this.paso('prestar.derecha', { nodo: nombre(nodo), hermano: nombre(hermano), presta, minimo: this.minimo }, { error: [nodo], activo: [presta] }, { respuesta: 1 });
		hermano.claves.shift();
		padre.claves[i] = presta;
		nodo.claves.push(separa);
		const hijo = hermano.hijos.shift();
		if (hijo) {
			nodo.hijos.push(hijo);
		}
		this.contarGiro(presta, separa, hijo);
	}

	contarGiro(presta, separa, hijo) {
		this.contar('prestamos');
		if (hijo) {
			this.paso('prestar.giraConHijo', { presta, separa, hijo: nombre(hijo) }, { activo: [presta, separa, hijo] });
		}
		else {
			this.paso('prestar.gira', { presta, separa }, { activo: [presta, separa] });
		}
	}

	/** Une el nodo corto, un hermano y la clave que los separaba. Devuelve el nodo que hay que revisar después. */
	fusionar(padre, i) {
		const s = Math.max(0, i - 1);
		const [izq, der] = [padre.hijos[s], padre.hijos[s + 1]];
		const [nodo, hermano] = i > 0 ? [der, izq] : [izq, der];
		const separa = padre.claves[s];
		this.paso('fusion.ver', { nodo: nombre(nodo), hermano: nombre(hermano), minimo: this.minimo }, { error: [nodo], comparando: [hermano] }, { respuesta: 2 });
		izq.claves.push(separa, ...der.claves);
		izq.hijos.push(...der.hijos);
		padre.claves.splice(s, 1);
		padre.hijos.splice(s + 1, 1);
		this.liberar(der);
		this.contar('fusiones');
		this.paso('fusion.une', { separa, unido: nombre(izq) }, { activo: [separa] });
		return this.revisarPadre(padre, izq, separa);
	}

	/** El padre ha perdido una clave y un hijo. Devuelve el nodo que hay que revisar después. */
	revisarPadre(padre, unido, separa) {
		if (padre.claves.length === 0 && padre === this.raiz) {
			this.raiz = unido;
			this.liberar(padre);
			this.paso('padre.raizVacia', { separa, unido: nombre(unido) }, { activo: [unido] }, { respuesta: 2 });
			return unido;
		}
		const falta = this.leFaltan(padre);
		const clave = padre === this.raiz ? 'padre.raiz' : falta ? 'padre.falta' : 'padre.basta';
		this.paso(clave, { separa, padre: nombre(padre), minimo: this.minimo }, { [falta ? 'error' : 'activo']: [padre] }, { respuesta: falta ? 1 : 0 });
		return padre;
	}

	// ---- Páginas --------------------------------------------------------------

	/** Un nodo nuevo ocupa la primera página libre. */
	nuevoNodo(claves, hijos = []) {
		const nodo = { id: this.id(), claves, hijos };
		const libre = this.paginas.indexOf(null);
		this.paginas[libre < 0 ? this.paginas.length : libre] = nodo;
		return nodo;
	}

	liberar(nodo) {
		this.paginas[this.paginas.indexOf(nodo)] = null;
	}

	// ---- Consultas ------------------------------------------------------------

	/** Todos los nodos, de arriba abajo y de izquierda a derecha en cada rama. */
	nodos(nodo = this.raiz) {
		return nodo ? [nodo, ...nodo.hijos.flatMap(h => this.nodos(h))] : [];
	}

	/** Las claves de menor a mayor, como datos. */
	enOrden(nodo = this.raiz) {
		if (!nodo) {
			return [];
		}
		return nodo.hijos.length === 0 ? nodo.claves : nodo.hijos.flatMap((h, i) => [...this.enOrden(h), ...nodo.claves.slice(i, i + 1)]);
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
			return `Árbol B de orden ${this.orden}, vacío.`;
		}
		const decir = n => (n.claves.map(c => mostrar(c.v)).join(', ') || 'vacío') + (n.hijos.length ? ` (${n.hijos.map(decir).join('; ')})` : '');
		return `Árbol B de orden ${this.orden}. Raíz ${decir(this.raiz)}.`;
	}
}

/** { c0, c1, ... } para nombrar las claves en las opciones de una pregunta. */
function numeradas(claves) {
	return Object.fromEntries(claves.map((c, k) => [`c${k}`, c]));
}
