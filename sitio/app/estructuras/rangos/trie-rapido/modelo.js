import { Modelo } from '../../../nucleo/modelo.js';

export const CIFRAS = 4;
export const TOTAL = 2 ** CIFRAS;
/** Cuántos números caben en el dibujo. */
export const CAPACIDAD = 8;

export const enBinario = n => n.toString(2).padStart(CIFRAS, '0');

/**
 * Trie rápido (x-fast) para números de 4 cifras binarias.
 *
 * Es un árbol de prefijos: de cada nodo sale un hijo 0 y un hijo 1, y los números
 * están abajo, enlazados en una lista ordenada. Lo que lo hace rápido son dos
 * añadidos: una tabla hash por nivel, con los prefijos de ese tamaño, y un atajo
 * en cada nodo al que le falta un hijo.
 *
 * Si falta el hijo 1, el atajo lleva al mayor número de debajo; si falta el 0, al
 * menor. Son los vecinos de cualquier número que intente bajar por ese hueco.
 */
export class TrieRapido extends Modelo {
	crear() {
		// Una tabla por nivel: prefijo → nodo. En la última, los números enteros.
		this.tablas = Array.from({ length: CIFRAS + 1 }, () => ({}));
		this.raiz = this.nodoNuevo('');
		// El número que se busca y los niveles entre los que se sigue dudando.
		this.consulta = null;
	}

	nodoNuevo(prefijo) {
		const nodo = { id: this.id(), prefijo, hijos: [null, null], atajo: null };
		this.tablas[prefijo.length][prefijo] = nodo;
		return nodo;
	}

	// ---- Encontrar el prefijo más largo -----------------------------------------

	/** Búsqueda binaria sobre los niveles. Devuelve el nodo más hondo del camino de ese número. */
	buscarPrefijo(valor) {
		const bits = enBinario(valor);
		const c = { v: valor, prefijos: Array.from({ length: CIFRAS + 1 }, (_, i) => bits.slice(0, i)), desde: 0, hasta: CIFRAS };
		this.consulta = c;
		this.paso('buscar.inicio', { valor, bits });
		while (c.desde < c.hasta) {
			this.preguntarEnMedio(c);
		}
		return this.tablas[c.desde][c.prefijos[c.desde]];
	}

	preguntarEnMedio(c) {
		const n = Math.ceil((c.desde + c.hasta) / 2);
		const prefijo = c.prefijos[n];
		const nodo = this.tablas[n][prefijo];
		const datos = { n, prefijo: nodo ? nombre(nodo) : entreComillas(prefijo), con: niveles(n, c.hasta), sin: niveles(c.desde, n - 1), quedan: niveles(c.desde, c.hasta) };
		if (nodo) {
			c.desde = n;
		}
		else {
			c.hasta = n - 1;
		}
		this.contar('preguntas');
		const acaba = c.desde === c.hasta;
		if (acaba) {
			datos.mejor = nombre(this.tablas[c.desde][c.prefijos[c.desde]]);
		}
		this.paso(`buscar.${nodo ? 'esta' : 'falta'}${acaba ? 'Fin' : ''}`, datos, { comparando: [`tabla${n}`, `cifras${n}`], encontrado: [nodo] }, { respuesta: nodo ? 0 : 1 });
	}

	/** Del nodo más hondo al número al que lleva su atajo. Devuelve también la cifra que faltaba. */
	seguirAtajo(nodo, valor) {
		const cifra = Number(enBinario(valor)[nodo.prefijo.length]);
		const hoja = nodo.atajo;
		this.contar('saltos');
		this.paso(nodo === this.raiz ? 'atajo.raiz' : 'atajo.nodo', { p: nombre(nodo), cifra, hoja }, { activo: [nodo, `${nodo.id}.atajo`, hoja] });
		return { hoja, cifra };
	}

	// ---- Siguiente y anterior ---------------------------------------------------

	siguiente({ valor }) {
		this.buscarVecino(valor, 'sig');
	}

	anterior({ valor }) {
		this.buscarVecino(valor, 'ant');
	}

	buscarVecino(valor, lado) {
		if (this.vacio) {
			this.paso('vacio');
			return;
		}
		const nodo = this.buscarPrefijo(valor);
		if (nodo.prefijo.length === CIFRAS) {
			this.contarVecino(`${lado}.guardado`, { valor: nodo }, nodo, nodo[lado]);
		}
		else {
			const { hoja, cifra } = this.seguirAtajo(nodo, valor);
			const datos = { valor, hoja, p: nombre(nodo) };
			// El atajo de un hueco 1 lleva al anterior; el de un hueco 0, al siguiente.
			if ((cifra === 0) === (lado === 'sig')) {
				this.paso(`${lado}.justo`, datos, { encontrado: [hoja] }, { respuesta: 0 });
			}
			else {
				this.contarVecino(`${lado}.enLista`, datos, hoja, hoja[lado], { respuesta: lado === 'sig' ? 1 : 2 });
			}
		}
		this.consulta = null;
	}

	/** La respuesta está al lado de una hoja en la lista, si es que hay alguien. */
	contarVecino(clave, datos, hoja, vecino, extra) {
		if (vecino) {
			this.contar('saltos');
			this.paso(clave, { ...datos, r: vecino }, { activo: [hoja], encontrado: [vecino] }, extra);
		}
		else {
			this.paso(`${clave}Nadie`, datos, { activo: [hoja] });
		}
	}

	consultar({ valor }) {
		const hoja = this.tablas[CIFRAS][enBinario(valor)];
		this.contar('preguntas');
		this.paso(hoja ? 'consultar.si' : 'consultar.no', { valor: hoja || valor, bits: enBinario(valor) }, { comparando: [`tabla${CIFRAS}`], encontrado: [hoja] });
	}

	// ---- Insertar ---------------------------------------------------------------

	insertar({ valor }) {
		const bits = enBinario(valor);
		const numeros = this.hojas();
		if (this.tablas[CIFRAS][bits]) {
			this.contar('preguntas');
			this.paso('insertar.repetido', { valor: this.tablas[CIFRAS][bits] }, { encontrado: [this.tablas[CIFRAS][bits]] });
			return;
		}
		if (numeros.length >= CAPACIDAD) {
			this.paso('lleno', { maximo: CAPACIDAD });
			return;
		}
		const hondo = this.vacio ? this.raiz : this.buscarPrefijo(valor);
		const hoja = this.meterEnLista(valor, hondo);
		const nuevos = this.crearCamino(hondo, hoja);
		this.ponerAtajos(hondo, nuevos, hoja);
		this.consulta = null;
		this.paso('insertar.fin', { valor: hoja }, { encontrado: [hoja] });
	}

	/** El atajo del nodo más hondo dice al lado de quién va el número nuevo. */
	meterEnLista(valor, hondo) {
		const hoja = { id: this.id(), prefijo: enBinario(valor), v: valor, ant: null, sig: null };
		let vecina = null;
		let cifra = 0;
		if (!this.vacio) {
			({ hoja: vecina, cifra } = this.seguirAtajo(hondo, valor));
			hoja.ant = cifra === 1 ? vecina : vecina.ant;
			hoja.sig = cifra === 1 ? vecina.sig : vecina;
		}
		const { ant, sig } = hoja;
		this.tablas[CIFRAS][hoja.prefijo] = hoja;
		if (!ant && !sig) {
			this.paso('insertar.sola', { valor: hoja }, { nuevo: [hoja] });
			return hoja;
		}
		this.contar('enlaces', ant && sig ? 2 : 1);
		this.paso(ant && sig ? 'insertar.entre' : ant ? 'insertar.alFinal' : 'insertar.alPrincipio', { valor: hoja, a: ant, b: sig, hoja: vecina }, { nuevo: [hoja] }, { respuesta: cifra });
		for (const [vecino, lado] of [[ant, 'sig'], [sig, 'ant']]) {
			if (vecino) {
				vecino[lado] = hoja;
				this.contar('enlaces');
			}
		}
		const flechas = [ant && `${ant.id}.sig`, sig && `${sig.id}.ant`];
		this.paso(ant && sig ? 'insertar.enlazaDos' : 'insertar.enlazaUno', { valor: hoja, a: ant || sig, b: sig }, { activo: [hoja, ...flechas] });
		return hoja;
	}

	/** Crea los prefijos que faltan entre un nodo y la hoja nueva. */
	crearCamino(hondo, hoja) {
		const nuevos = [];
		let nodo = hondo;
		for (let n = hondo.prefijo.length + 1; n < CIFRAS; n++) {
			const hijo = this.nodoNuevo(hoja.prefijo.slice(0, n));
			colgar(nodo, hijo);
			nuevos.push(hijo);
			nodo = hijo;
		}
		colgar(nodo, hoja);
		if (nuevos.length > 0) {
			this.contar('creados', nuevos.length);
			this.paso('insertar.camino', { valor: hoja, p: nombre(hondo), n: nuevos.length, lista: nuevos.map(nombre) }, { nuevo: nuevos });
		}
		else {
			this.paso('insertar.cuelga', { valor: hoja, p: nombre(hondo) }, { activo: [hondo, hoja] });
		}
		return nuevos;
	}

	ponerAtajos(hondo, nuevos, hoja) {
		const conHueco = [...nuevos];
		if (hondo.atajo) {
			hondo.atajo = null;
			this.paso('insertar.sinHueco', { p: nombre(hondo) }, { activo: [hondo] });
		}
		else {
			// Solo pasa con el primer número: la raíz no tenía ni hijos ni atajo.
			conHueco.unshift(hondo);
		}
		if (conHueco.length > 0) {
			conHueco.forEach(n => { n.atajo = hoja; });
			this.paso('insertar.atajosNuevos', { valor: hoja, n: conHueco.length }, { activo: [hoja, ...conHueco.map(n => `${n.id}.atajo`)] });
		}
		for (const nodo of this.antepasados(hondo)) {
			const antes = nodo.atajo;
			if (antes && (faltaElUno(nodo) ? hoja.v > antes.v : hoja.v < antes.v)) {
				nodo.atajo = hoja;
				this.paso('insertar.atajoMejora', { valor: hoja, p: nombre(nodo), antes, cual: extremo(nodo) }, { activo: [nodo, `${nodo.id}.atajo`, hoja] });
			}
		}
	}

	// ---- Eliminar ---------------------------------------------------------------

	eliminar({ valor }) {
		const hoja = this.tablas[CIFRAS][enBinario(valor)];
		this.contar('preguntas');
		if (!hoja) {
			this.paso('eliminar.noEsta', { valor }, { comparando: [`tabla${CIFRAS}`] });
			return;
		}
		this.paso('eliminar.esta', { valor: hoja }, { borrar: [hoja] });
		this.sacarDeLista(hoja);
		const { queda, sobran } = this.repartir(hoja);
		this.corregirAtajos(queda, hoja);
		this.podar(queda, sobran, hoja);
		if (this.vacio) {
			this.paso('eliminar.vacio', { valor });
			return;
		}
		// A quien ha perdido un hijo le ha quedado un hueco.
		queda.atajo = faltaElUno(queda) ? hoja.ant : hoja.sig;
		this.paso('eliminar.atajoNuevo', { p: nombre(queda), cifra: faltaElUno(queda) ? 1 : 0, cual: this.cualQueda(queda), hoja: queda.atajo }, { activo: [queda, `${queda.id}.atajo`, queda.atajo] });
		this.paso('eliminar.fin', { valor });
	}

	sacarDeLista(hoja) {
		const { ant, sig } = hoja;
		if (ant) {
			ant.sig = sig;
		}
		if (sig) {
			sig.ant = ant;
		}
		// Se queda sin sitio en la lista, pero recuerda a sus vecinos: harán falta para los atajos.
		hoja.fuera = true;
		if (ant && sig) {
			this.contar('enlaces', 2);
			this.paso('eliminar.enlazaDos', { valor: hoja, a: ant, b: sig }, { borrar: [hoja], activo: [`${ant.id}.sig`, `${sig.id}.ant`] });
		}
		else if (ant || sig) {
			this.contar('enlaces');
			this.paso('eliminar.enlazaUno', { valor: hoja, a: ant || sig, cual: ant ? 'último' : 'primero' }, { borrar: [hoja], activo: [ant || sig] });
		}
	}

	/** Separa el camino de una hoja: hasta qué nodo se queda y cuáles solo llevaban a ella. */
	repartir(hoja) {
		const camino = this.antepasados(hoja);
		const queda = camino.find(n => n.hijos.filter(Boolean).length === 2) || this.raiz;
		return { queda, sobran: camino.slice(0, camino.indexOf(queda)) };
	}

	/** Por encima del nodo que se queda, ningún atajo puede seguir llevando a la hoja que se va. */
	corregirAtajos(queda, hoja) {
		for (const nodo of this.antepasados(queda)) {
			if (nodo.atajo === hoja) {
				nodo.atajo = faltaElUno(nodo) ? hoja.ant : hoja.sig;
				this.paso('eliminar.atajoCambia', { valor: hoja, p: nombre(nodo), hoja: nodo.atajo, cual: this.cualQueda(nodo, hoja) }, { borrar: [hoja], activo: [nodo, `${nodo.id}.atajo`] });
			}
		}
	}

	/** Cómo llamar al destino de un atajo, sin contar la hoja que se va. */
	cualQueda(nodo, seVa) {
		const debajo = this.hojas().filter(h => h !== seVa && h.prefijo.startsWith(nodo.prefijo));
		return `${debajo.length === 1 ? 'único' : extremo(nodo)} número`;
	}

	podar(queda, sobran, hoja) {
		const rama = sobran.at(-1) || hoja;
		for (const n of [...sobran, hoja]) {
			delete this.tablas[n.prefijo.length][n.prefijo];
		}
		queda.hijos[queda.hijos.indexOf(rama)] = null;
		if (this.vacio) {
			queda.atajo = null;
			return;
		}
		const datos = { valor: { texto: hoja.v }, p: nombre(queda) };
		if (sobran.length > 0) {
			this.paso('eliminar.poda', { ...datos, n: sobran.length, lista: sobran.map(n => entreComillas(n.prefijo)).reverse() }, { activo: [queda] });
		}
		else {
			this.paso('eliminar.hoja', datos, { activo: [queda] });
		}
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Lo que hay dentro --------------------------------------------------------

	get vacio() {
		return !this.raiz.hijos.some(Boolean);
	}

	/** Los nodos por encima de uno, del más cercano a la raíz. */
	antepasados({ prefijo }) {
		return Array.from({ length: prefijo.length }, (_, i) => prefijo.slice(0, prefijo.length - 1 - i)).map(p => this.tablas[p.length][p]);
	}

	/** Las hojas de la última tabla, de menor a mayor. */
	hojas() {
		return Object.values(this.tablas[CIFRAS]).sort((a, b) => a.v - b.v);
	}

	describir() {
		const numeros = this.hojas().map(h => h.v);
		return numeros.length === 0 ? 'Trie vacío: solo está la raíz.' : `Trie con los números ${numeros.join(', ')}.`;
	}
}

const faltaElUno = nodo => !nodo.hijos[1];
const extremo = nodo => (faltaElUno(nodo) ? 'mayor' : 'menor');
// Entre comillas, para no confundir el prefijo «10» con el número 10.
const entreComillas = prefijo => `«${prefijo}»`;
const nombre = nodo => ({ texto: nodo.prefijo ? entreComillas(nodo.prefijo) : 'la raíz', id: nodo.id });
const niveles = (a, b) => (a === b ? `Solo el nivel ${a}` : `Los niveles del ${a} al ${b}`);

function colgar(padre, hijo) {
	padre.hijos[Number(hijo.prefijo.at(-1))] = hijo;
}
