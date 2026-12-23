import { Modelo } from '../../../nucleo/modelo.js';
import { EJEMPLOS } from './ejemplos.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAX_NODOS = 15;
export const MAX_NIVELES = 5;
export const FORMAS = ['lleno', 'completo', 'perfecto', 'degenerado'];

const LADOS = ['izq', 'der'];
const NOMBRE = { izq: 'izquierdo', der: 'derecho' };
const SI = { respuesta: 0 };
const NO = { respuesta: 1 };

/**
 * Lo que un árbol binario es, se guarde como se guarde.
 *
 * Un «sitio» es un nodo en el árbol enlazado y un número de casilla en el arreglo.
 * Cada representación dice cuál es la raíz, cómo se baja a un hijo y qué dato hay en
 * un sitio; lo demás no necesita saber más. El dato de cada valor lleva por
 * identidad el propio valor, así que no puede haber dos iguales.
 */
class ArbolBinario extends Modelo {
	crear({ ejemplo = 'completo' } = {}) {
		this.limpiar();
		this.plantar(EJEMPLOS[ejemplo].arbol);
	}

	/** Borra lo que dejó escrito la operación anterior. */
	limpiar() {
		// El número que se ve junto a cada valor: su altura o su puesto por niveles.
		this.medidas = {};
		// Qué formas se han comprobado ya: sí, no o todavía nulo.
		this.formas = null;
	}

	/** Prepara una operación. Devuelve false si no hay árbol. */
	empezar() {
		this.limpiar();
		if (this.raizActual() === null) {
			this.paso('vacio');
			return false;
		}
		return true;
	}

	// ---- Añadir ---------------------------------------------------------------------

	colgar({ valor: escrito, padre: idPadre, lado }) {
		const valor = escrito.toUpperCase();
		if (!this.admite(valor)) {
			return;
		}
		const padre = this.buscar(idPadre);
		if (padre === null) {
			this.paso('noEsta', { valor: idPadre });
			return;
		}
		const hijo = this.hijo(padre, lado);
		if (hijo !== null) {
			this.paso('colgar.ocupado', { padre: this.datoEn(padre), hijo: this.datoEn(hijo), lado: NOMBRE[lado] }, { activo: [this.marca(hijo)] });
			return;
		}
		if (this.nivelDe(padre) >= MAX_NIVELES) {
			this.paso('colgar.hondo', { padre: this.datoEn(padre), maximo: MAX_NIVELES }, { activo: [this.marca(padre)] });
			return;
		}
		this.colgarEn(padre, lado, valor);
	}

	/** Sin elegir sitio: el primer hueco, por niveles y de izquierda a derecha. */
	rellenar({ valor: escrito }) {
		const valor = escrito.toUpperCase();
		if (this.admite(valor)) {
			const { padre, lado } = this.primerHueco();
			this.rellenarEn(padre, lado, valor);
		}
	}

	/** Descarta los repetidos y el árbol lleno; si está vacío, planta la raíz. */
	admite(valor) {
		this.limpiar();
		const repetido = this.buscar(valor);
		if (repetido !== null) {
			this.paso('colgar.repetido', { valor: this.datoEn(repetido) }, { activo: [this.marca(repetido)] });
			return false;
		}
		if (this.sitios().length >= MAX_NODOS) {
			this.paso('colgar.tope', { maximo: MAX_NODOS });
			return false;
		}
		if (this.raizActual() === null) {
			this.ponerRaiz(valor);
			return false;
		}
		return true;
	}

	primerHueco() {
		const padre = this.sitios().find(n => this.hijosDe(n).length < 2);
		return { padre, lado: this.hijo(padre, 'izq') === null ? 'izq' : 'der' };
	}

	// ---- Quitar -----------------------------------------------------------------------

	quitar({ nodo: id }) {
		if (!this.empezar()) {
			return;
		}
		const n = this.buscar(id);
		if (n === null) {
			this.paso('noEsta', { valor: id });
			return;
		}
		const dato = this.datoEn(n);
		if (this.hijosDe(n).length === 0) {
			this.paso('quitar.hoja', { valor: dato }, { borrar: [this.marca(n)] });
			this.quitarHoja(n);
			return;
		}
		const ultimo = this.sitios().at(-1);
		this.paso('quitar.interno', { valor: dato }, { borrar: [this.marca(n)] });
		this.contarBusqueda(ultimo);
		this.paso('quitar.ultimo', { valor: dato, ultimo: this.datoEn(ultimo) }, { borrar: [this.marca(n)], activo: [this.marca(ultimo)] });
		this.sustituir(n, ultimo);
	}

	// ---- Qué forma tiene -----------------------------------------------------------------

	clasificar() {
		if (!this.empezar()) {
			return;
		}
		this.formas = { lleno: null, completo: null, perfecto: null, degenerado: null };
		this.verSiEsLleno();
		this.verSiEsCompleto();
		this.verSiEsPerfecto();
		this.verSiEsDegenerado();
		const cumple = FORMAS.filter(f => this.formas[f]);
		this.paso(cumple.length > 0 ? 'forma.fin' : 'forma.ninguna', { formas: enumerar(cumple) });
	}

	verSiEsLleno() {
		const orden = this.sitios();
		const conUno = orden.find(n => this.hijosDe(n).length === 1);
		this.formas.lleno = conUno === undefined;
		this.contar('visitas', this.formas.lleno ? orden.length : orden.indexOf(conUno) + 1);
		if (this.formas.lleno) {
			const hojas = orden.filter(n => this.hijosDe(n).length === 0).length;
			this.paso('forma.lleno.si', { hojas, internos: orden.length - hojas }, {}, SI);
		}
		else {
			this.paso('forma.lleno.no', { valor: this.datoEn(conUno) }, { error: [this.marca(conUno)] }, NO);
		}
	}

	/** Completo: contando los sitios por niveles, nadie va detrás de un hueco. */
	verSiEsCompleto() {
		const orden = this.sitios();
		const hueco = this.primerHueco();
		// Hasta el padre del hueco todos tienen dos hijos, así que delante hay justo estos.
		const delante = 1 + 2 * orden.indexOf(hueco.padre) + (hueco.lado === 'der' ? 1 : 0);
		const siguiente = orden[delante];
		this.formas.completo = siguiente === undefined;
		this.contar('visitas', Math.min(orden.length, delante + 1));
		this.explicarCompleto(hueco, siguiente, orden.at(-1));
		this.medidas = {};
	}

	verSiEsPerfecto() {
		const niveles = this.niveles();
		const flojo = niveles.findIndex((fila, k) => fila.length < 2 ** k);
		this.formas.perfecto = flojo < 0;
		this.contar('visitas', this.sitios().length);
		if (niveles.length === 1) {
			this.paso('forma.perfecto.raiz.si', { valor: this.datoEn(this.raizActual()) }, {}, SI);
		}
		else if (this.formas.perfecto) {
			this.paso('forma.perfecto.si', { suma: niveles.map(f => f.length).join(' + '), total: this.sitios().length }, {}, SI);
		}
		else {
			this.paso('forma.perfecto.no', { nivel: flojo + 1, caben: 2 ** flojo, hay: niveles[flojo].length }, { error: this.huecosDe(flojo) }, NO);
		}
	}

	verSiEsDegenerado() {
		const orden = this.sitios();
		const conDos = orden.find(n => this.hijosDe(n).length === 2);
		this.formas.degenerado = conDos === undefined;
		this.contar('visitas', this.formas.degenerado ? orden.length : orden.indexOf(conDos) + 1);
		if (this.formas.degenerado) {
			this.paso('forma.degenerado.si', {}, {}, SI);
		}
		else {
			this.paso('forma.degenerado.no', { valor: this.datoEn(conDos) }, { error: [this.marca(conDos)] }, NO);
		}
	}

	// ---- Consultas ------------------------------------------------------------------------

	hijosDe(n) {
		return LADOS.map(lado => this.hijo(n, lado)).filter(h => h !== null);
	}

	/** Los sitios ocupados, fila a fila. */
	niveles() {
		const filas = [];
		const raiz = this.raizActual();
		for (let fila = raiz === null ? [] : [raiz]; fila.length > 0; fila = fila.flatMap(n => this.hijosDe(n))) {
			filas.push(fila);
		}
		return filas;
	}

	sitios() {
		return this.niveles().flat();
	}

	valores() {
		return this.sitios().map(n => this.datoEn(n).v);
	}

	buscar(id) {
		return this.sitios().find(n => this.datoEn(n).id === id) ?? null;
	}

	/** La raíz está en el nivel 1. */
	nivelDe(n) {
		return this.niveles().findIndex(fila => fila.includes(n)) + 1;
	}

	/** De quién cuelga y por qué lado. */
	padreDe(n) {
		for (const padre of this.sitios()) {
			const lado = LADOS.find(l => this.hijo(padre, l) === n);
			if (lado) {
				return { padre, lado };
			}
		}
		return null;
	}

	describir() {
		if (this.raizActual() === null) {
			return 'Árbol vacío.';
		}
		const decir = n => {
			const hijos = LADOS.filter(l => this.hijo(n, l) !== null).map(l => `a la ${l === 'izq' ? 'izquierda' : 'derecha'}, ${decir(this.hijo(n, l))}`);
			return (this.datoEn(n)?.v ?? 'nodo sin valor') + (hijos.length ? ` (${hijos.join('; ')})` : '');
		};
		return `Raíz ${decir(this.raizActual())}.`;
	}
}

/** Unos pocos números entre los que elegir, de menor a mayor. */
function elegirNumero(correcto, otros) {
	const opciones = [...new Set([correcto, ...otros])].sort((a, b) => a - b).map(String);
	return { respuesta: { correcta: opciones.indexOf(String(correcto)), opciones } };
}

// ---- Con enlaces -----------------------------------------------------------------------

/** Cada nodo guarda su dato y dos enlaces. */
export class Enlazado extends ArbolBinario {
	plantar(rama) {
		// Un nodo recién creado, al que todavía no señala nadie: { nodo, padre, lado }.
		this.suelto = null;
		const crecer = r => {
			if (!r) {
				return null;
			}
			const n = this.nodo(r[0]);
			n.izq = crecer(r[1]);
			n.der = crecer(r[2]);
			return n;
		};
		this.raiz = crecer(rama);
	}

	nodo(v) {
		return { id: this.id(), dato: { id: v, v }, izq: null, der: null };
	}

	raizActual() { return this.raiz; }
	hijo(n, lado) { return n[lado]; }
	datoEn(n) { return n.dato; }
	marca(n) { return n; }

	// ---- Añadir ----

	ponerRaiz(valor) {
		this.raiz = this.nodo(valor);
		this.contar('enlaces');
		this.paso('enlazado.raiz', { valor: this.raiz.dato }, { nuevo: [this.raiz] });
	}

	colgarEn(padre, lado, valor) {
		const nodo = this.nodo(valor);
		this.suelto = { nodo, padre: padre.id, lado };
		this.paso('enlazado.nuevo', { valor: nodo.dato, padre: padre.dato, lado: NOMBRE[lado] }, { nuevo: [nodo] });
		padre[lado] = nodo;
		this.suelto = null;
		this.contar('enlaces');
		this.paso('enlazado.engancha', { valor: nodo.dato, padre: padre.dato, lado: NOMBRE[lado] }, { nuevo: [nodo], activo: [`${padre.id}.${lado}`] });
	}

	rellenarEn(padre, lado, valor) {
		const orden = this.sitios();
		const llenos = orden.slice(0, orden.indexOf(padre));
		if (llenos.length > 0) {
			this.contar('visitas', llenos.length);
			this.paso('enlazado.hueco.llenos', { valor, n: llenos.length, llenos: llenos.map(n => n.dato.v) }, { visitado: llenos });
		}
		this.contar('visitas');
		this.paso('enlazado.hueco', { valor, padre: padre.dato, lado: NOMBRE[lado] }, { visitado: llenos, activo: [padre, `${padre.id}.${lado}.nulo`] }, this.preguntarHueco());
		this.colgarEn(padre, lado, valor);
	}

	/** El primer hueco, el que le sigue y el último. */
	preguntarHueco() {
		const huecos = this.sitios().flatMap(n => LADOS.filter(l => !n[l]).map(l => `El ${NOMBRE[l]} de ${n.dato.v}`));
		const opciones = [...new Set([huecos[0], huecos[1], huecos.at(-1)])].sort((a, b) => a.localeCompare(b, 'es'));
		return { respuesta: { correcta: opciones.indexOf(huecos[0]), opciones } };
	}

	// ---- Quitar ----

	quitarHoja(n) {
		const { v } = n.dato;
		const de = this.padreDe(n);
		this.contar('enlaces');
		if (!de) {
			this.raiz = null;
			this.paso('quitar.unico', { valor: { texto: v } });
			return;
		}
		// Hasta dar con el padre se mira desde la raíz, por niveles.
		this.contar('visitas', this.sitios().indexOf(de.padre) + 1);
		de.padre[de.lado] = null;
		this.paso('enlazado.quitar.suelta', { valor: { texto: v }, padre: de.padre.dato, lado: NOMBRE[de.lado] }, { activo: [`${de.padre.id}.${de.lado}`, `${de.padre.id}.${de.lado}.nulo`] });
	}

	/** Para saber cuál es el último hay que pasar por todos. */
	contarBusqueda() {
		this.contar('visitas', this.sitios().length);
	}

	/** El valor del último ocupa el sitio de n, y el nodo del último se quita. */
	sustituir(n, ultimo) {
		const quitado = { texto: n.dato.v };
		const { padre, lado } = this.padreDe(ultimo);
		n.dato = ultimo.dato;
		ultimo.dato = null;
		this.contar('movimientos');
		this.paso('enlazado.quitar.sube', { valor: quitado, ultimo: n.dato }, { activo: [n], borrar: [ultimo] });
		padre[lado] = null;
		this.contar('enlaces');
		this.paso('enlazado.quitar.vacio', { padre: padre.dato, lado: NOMBRE[lado] }, { activo: [`${padre.id}.${lado}`, `${padre.id}.${lado}.nulo`] });
	}

	// ---- Medir y explicar ----

	/** De abajo arriba: la altura de cada nodo sale de la de sus dos ramas. */
	medirAltura() {
		if (!this.empezar()) {
			return;
		}
		const orden = this.niveles().reverse().flat();
		const hojas = orden.filter(n => !n.izq && !n.der);
		hojas.forEach(n => { this.medidas[n.dato.id] = 1; });
		this.contar('visitas', hojas.length);
		this.paso('altura.hojas', {}, { activo: hojas });
		orden.filter(n => !hojas.includes(n)).forEach(n => this.medirNodo(n));
		const altura = this.medidas[this.raiz.dato.id];
		const total = orden.length;
		const minima = Math.floor(Math.log2(total)) + 1;
		const caso = total > 2 && altura === total ? 'lista' : altura === minima ? 'justa' : 'fin';
		this.paso(`altura.${caso}`, { altura, total, minima, caben: 2 ** altura - 1 }, { solucion: total > 1 ? this.caminoMasLargo() : [this.raiz] });
	}

	medirNodo(n) {
		const mide = h => (h ? this.medidas[h.dato.id] : 0);
		const [izq, der] = [mide(n.izq), mide(n.der)];
		const altura = 1 + Math.max(izq, der);
		this.medidas[n.dato.id] = altura;
		this.contar('visitas');
		const datos = { valor: n.dato, izq, der, altura, mayor: altura - 1, lado: n.izq ? 'izquierda' : 'derecha' };
		if (izq > 0 && der > 0) {
			// Los fallos típicos: olvidarse de contar el nodo y sumar las dos ramas.
			this.paso('altura.dos', datos, { activo: [n] }, elegirNumero(altura, [altura - 1, izq + der + 1]));
		}
		else {
			this.paso('altura.una', datos, { activo: [n] });
		}
	}

	/** Los enlaces que llevan de la raíz al fondo, bajando siempre por la rama más alta. */
	caminoMasLargo() {
		const camino = [];
		const alto = h => (h ? this.medidas[h.dato.id] : 0);
		for (let n = this.raiz; n.izq || n.der;) {
			const lado = alto(n.izq) >= alto(n.der) ? 'izq' : 'der';
			camino.push(`${n.id}.${lado}`);
			n = n[lado];
		}
		return camino;
	}

	/** Los enlaces nulos de la fila k; la raíz está en la 0. */
	huecosDe(k) {
		return this.niveles()[k - 1].flatMap(n => LADOS.filter(lado => !n[lado]).map(lado => `${n.id}.${lado}.nulo`));
	}

	explicarCompleto({ padre, lado }, siguiente, ultimo) {
		this.sitios().forEach((n, i) => { this.medidas[n.dato.id] = i + 1; });
		if (siguiente === undefined) {
			this.paso('enlazado.completo.si', { ultimo: ultimo.dato }, { activo: [ultimo] }, SI);
			return;
		}
		this.paso('enlazado.completo.no', { padre: padre.dato, lado: NOMBRE[lado], valor: siguiente.dato }, { error: [`${padre.id}.${lado}.nulo`], activo: [siguiente] }, NO);
	}

	verParientes({ nodo: id }) {
		if (!this.empezar()) {
			return;
		}
		const n = this.buscar(id);
		if (n === null) {
			this.paso('noEsta', { valor: id });
			return;
		}
		const caso = n.izq && n.der ? 'dos' : n.izq || n.der ? 'uno' : 'ninguno';
		this.contar('accesos', 2);
		this.paso(`enlazado.hijos.${caso}`, { valor: n.dato, izq: n.izq?.dato, der: n.der?.dato, hijo: (n.izq || n.der)?.dato, lado: n.izq ? 'izquierdo' : 'derecho', otro: n.izq ? 'derecho' : 'izquierdo' }, { activo: [n], encontrado: this.hijosDe(n) });
		if (n === this.raiz) {
			this.paso('enlazado.padre.raiz', { valor: n.dato }, { activo: [n] });
			return;
		}
		const { padre } = this.padreDe(n);
		const mirados = this.sitios().indexOf(padre) + 1;
		this.contar('visitas', mirados);
		this.paso('enlazado.padre', { valor: n.dato, padre: padre.dato, mirados }, { activo: [n], encontrado: [padre] });
	}

	/** Todos los nodos que hay en memoria, aunque alguno no cuelgue de nadie. */
	enMemoria() {
		return [...this.sitios(), ...(this.suelto ? [this.suelto.nodo] : [])];
	}
}

// ---- En un arreglo ------------------------------------------------------------------------

const izquierda = i => 2 * i + 1;
const padre = i => (i - 1) >> 1;
const nivel = i => Math.floor(Math.log2(i + 1)) + 1;
const casillasPara = niveles => 2 ** niveles - 1;

/** Sin enlaces: la posición de cada valor dice dónde están su padre y sus hijos. */
export class EnArreglo extends ArbolBinario {
	plantar(rama) {
		this.casillas = Array(casillasPara(3)).fill(null);
		const poner = (r, i) => {
			if (r) {
				while (i >= this.casillas.length) {
					this.casillas.push(...Array(this.casillas.length + 1).fill(null));
				}
				this.casillas[i] = { id: r[0], v: r[0] };
				poner(r[1], izquierda(i));
				poner(r[2], izquierda(i) + 1);
			}
		};
		poner(rama, 0);
	}

	raizActual() { return this.casillas[0] ? 0 : null; }
	datoEn(i) { return this.casillas[i]; }
	marca(i) { return this.casillas[i]; }

	hijo(i, lado) {
		const h = izquierda(i) + (lado === 'der' ? 1 : 0);
		return this.casillas[h] ? h : null;
	}

	/** El dibujo numera las casillas que existen: preguntar por ellas sería regalar la respuesta. */
	seVe(posicion) {
		return posicion < this.casillas.length;
	}

	/** Las dos piezas de un sitio vacío: la casilla y su hueco en el árbol. */
	marcaVacia(i) {
		return [`a[${i}]`, `p${i}`];
	}

	// ---- Añadir ----

	ponerRaiz(valor) {
		this.casillas[0] = { id: valor, v: valor };
		this.contar('movimientos');
		this.paso('arreglo.raiz', { valor: this.casillas[0] }, { nuevo: [this.casillas[0]] });
	}

	colgarEn(i, lado, valor) {
		const mas = lado === 'izq' ? 1 : 2;
		const posicion = 2 * i + mas;
		this.contar('calculos');
		this.paso('arreglo.calcula', { padre: this.casillas[i], i, lado: NOMBRE[lado], mas, posicion }, { activo: [this.casillas[i], ...this.marcaVacia(posicion)] }, this.seVe(posicion) ? {} : elegirNumero(posicion, [2 * i, 2 * i + 1, 2 * i + 2]));
		this.guardar(posicion, valor);
	}

	rellenarEn(i, lado, valor) {
		const posicion = 2 * i + (lado === 'izq' ? 1 : 2);
		if (this.seVe(posicion)) {
			this.contar('accesos', posicion + 1);
			this.paso('arreglo.hueco', { posicion, padre: this.casillas[i], lado: NOMBRE[lado] }, { activo: this.marcaVacia(posicion) });
		}
		else {
			this.contar('accesos', posicion);
			this.paso('arreglo.hueco.fuera', { ultima: posicion - 1, posicion });
		}
		this.guardar(posicion, valor);
	}

	guardar(posicion, valor) {
		if (posicion >= this.casillas.length) {
			this.crecer(posicion);
		}
		const dato = { id: valor, v: valor };
		this.casillas[posicion] = dato;
		this.contar('movimientos');
		this.paso('arreglo.entra', { valor: dato, posicion, ocupadas: this.valores().length, casillas: this.casillas.length }, { nuevo: [dato] });
	}

	/** Un nivel más: tantas casillas nuevas como había, y una de propina. */
	crecer(posicion) {
		const antes = this.casillas.length;
		const copias = this.valores().length;
		this.casillas = [...this.casillas, ...Array(antes + 1).fill(null)];
		this.contar('reservas');
		this.contar('copias', copias);
		this.paso('arreglo.crece', { posicion, ultima: antes - 1, casillas: this.casillas.length, nivel: nivel(posicion), copias }, { activo: this.marcaVacia(posicion) });
	}

	// ---- Quitar ----

	quitarHoja(i) {
		const valor = { texto: this.casillas[i].v };
		this.casillas[i] = null;
		this.contar('movimientos');
		if (i === 0) {
			this.paso('quitar.unico', { valor });
			return;
		}
		this.paso('arreglo.quitar.vacia', { valor, posicion: i }, { activo: this.marcaVacia(i) });
	}

	/** El último se busca desde el final del arreglo. */
	contarBusqueda(ultimo) {
		this.contar('accesos', this.casillas.length - ultimo);
	}

	sustituir(i, ultimo) {
		const valor = { texto: this.casillas[i].v };
		this.casillas[i] = this.casillas[ultimo];
		this.casillas[ultimo] = null;
		this.contar('movimientos');
		this.paso('arreglo.quitar.sube', { valor, ultimo: this.casillas[i], posicion: i, antes: ultimo }, { activo: [this.casillas[i]] });
	}

	// ---- Medir y explicar ----

	/** No hace falta recorrer el árbol: basta saber en qué nivel cae la última. */
	medirAltura() {
		if (!this.empezar()) {
			return;
		}
		const ultima = this.casillas.findLastIndex(Boolean);
		this.contar('accesos', this.casillas.length - ultima);
		this.paso('arreglo.altura.ultima', { valor: this.casillas[ultima], posicion: ultima }, { activo: [this.casillas[ultima]] });
		const altura = nivel(ultima);
		const desde = casillasPara(altura - 1);
		this.contar('calculos');
		this.paso(altura === 1 ? 'arreglo.altura.sola' : 'arreglo.altura.fin', { altura, desde, hasta: 2 * desde, posicion: ultima }, { solucion: [this.casillas[ultima]] });
	}

	huecosDe(k) {
		return this.casillas.flatMap((dato, i) => (!dato && nivel(i) === k + 1 ? this.marcaVacia(i) : []));
	}

	explicarCompleto({ padre: i, lado }, siguiente, ultimo) {
		const hueco = 2 * i + (lado === 'izq' ? 1 : 2);
		if (siguiente === undefined) {
			this.paso('arreglo.completo.si', { ultimo: this.casillas[ultimo], posicion: ultimo }, { activo: [this.casillas[ultimo]] }, SI);
			return;
		}
		this.paso('arreglo.completo.no', { hueco, valor: this.casillas[siguiente], posicion: siguiente }, { error: this.marcaVacia(hueco), activo: [this.casillas[siguiente]] }, NO);
	}

	verParientes({ nodo: id }) {
		if (!this.empezar()) {
			return;
		}
		const i = this.buscar(id);
		if (i === null) {
			this.paso('noEsta', { valor: id });
			return;
		}
		const dato = this.casillas[i];
		const posiciones = [izquierda(i), izquierda(i) + 1];
		const dentro = this.seVe(posiciones[0]);
		// Los fallos típicos: mirar las que vienen detrás o equivocarse en una casilla.
		const opciones = [...new Set([i + 1, 2 * i, 2 * i + 1])].map(p => `${p} y ${p + 1}`);
		this.contar('calculos', 2);
		this.paso('arreglo.hijos', { valor: dato, i, a: posiciones[0], b: posiciones[1] }, { activo: [dato, ...(dentro ? posiciones.flatMap(p => this.casillas[p] ?? this.marcaVacia(p)) : [])] },
			dentro ? {} : { respuesta: { correcta: opciones.indexOf(posiciones.join(' y ')), opciones } });
		const [izq, der] = posiciones.map(p => this.casillas[p]);
		const caso = !dentro ? 'fuera' : izq && der ? 'dos' : izq || der ? 'uno' : 'ninguno';
		const vacia = izq ? posiciones[1] : posiciones[0];
		this.contar('accesos', dentro ? 2 : 0);
		this.paso(`arreglo.hijos.${caso}`, { valor: dato, izq, der, hijo: izq || der, a: posiciones[0], b: posiciones[1], vacia, ultima: this.casillas.length - 1 }, { activo: [dato], encontrado: [izq, der] });
		if (i === 0) {
			this.paso('arreglo.padre.raiz', { valor: dato }, { activo: [dato] });
			return;
		}
		const p = padre(i);
		this.contar('calculos');
		this.paso('arreglo.padre', { valor: dato, i, menos: i - 1, p, padre: this.casillas[p] }, { activo: [dato], encontrado: [this.casillas[p]] });
	}
}
