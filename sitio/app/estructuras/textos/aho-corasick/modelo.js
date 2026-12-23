import { Modelo } from '../../../nucleo/modelo.js';

export const MAX_PALABRAS = 6;

const entreComillas = (escrito, id) => ({ texto: `«${escrito}»`, id });
const ALFABETO = 'aábcdeéfghiíjklmnñoópqrstuúüvwxyz';
const porLetra = (a, b) => ALFABETO.indexOf(a.letra) - ALFABETO.indexOf(b.letra);

/** El final más largo de un texto, sin contar el entero, que cumple la condición. */
export const finalMasLargo = (escrito, sirve) => [...escrito].map((_, i) => escrito.slice(i + 1)).find(sirve);

/** Los ids de los enlaces, tal y como los llama el dibujo. */
const rama = (padre, hijo) => `${padre.id}.${hijo.letra}`;
const enlaceFallo = nodo => `${nodo.id}.fallo`;
const enlaceSalida = nodo => `${nodo.id}.salida`;

/**
 * Un trie con dos enlaces más en cada nodo:
 * { id, texto, letra, fin, hijos, fallo, salida }.
 */
export class AhoCorasick extends Modelo {
	crear() {
		this.raiz = this.nodo('', '');
		this.construido = false;
		this.soltar();
	}

	nodo(texto, letra) {
		return { id: this.id(), texto, letra, fin: false, hijos: [], fallo: null, salida: null };
	}

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.cola = null;
		this.texto = null;
		this.leidas = 0;
		this.actual = null;
		this.apariciones = [];
	}

	nombrar(nodo) {
		return nodo === this.raiz ? { texto: 'la raíz', id: nodo.id } : entreComillas(nodo.texto, nodo.id);
	}

	hijoPor(nodo, letra) {
		return nodo.hijos.find(h => h.letra === letra) || null;
	}

	/** Prepara una pregunta con la respuesta buena en cualquier puesto. Sin alternativas, no pregunta. */
	preguntar(buena, ...otras) {
		const opciones = [...new Set(otras)].filter(o => o !== buena);
		if (opciones.length === 0) {
			return {};
		}
		const correcta = this.azar(opciones.length + 1);
		opciones.splice(correcta, 0, buena);
		return { respuesta: { correcta, opciones } };
	}

	// ---- Fase 1: el trie ----------------------------------------------------------

	agregar({ palabra }) {
		const escrita = entreComillas(palabra);
		if (this.palabras().includes(palabra)) {
			this.paso('agregar.repetida', { palabra: escrita }, { encontrado: [this.nodoDe(palabra)] });
			return;
		}
		if (this.palabras().length === MAX_PALABRAS) {
			this.paso('agregar.lleno', { maximo: MAX_PALABRAS });
			return;
		}
		this.quitarEnlaces();
		this.actual = this.raiz;
		const compartidas = this.bajarPorLoCompartido(palabra);
		this.contarComienzo(escrita, compartidas, palabra.length);
		for (const letra of palabra.slice(compartidas)) {
			this.crearHijo(letra);
		}
		this.actual.fin = true;
		this.paso('agregar.marca', { nodo: this.nombrar(this.actual) }, { encontrado: [this.actual] });
		this.soltar();
	}

	/** Los enlaces dependen de todas las palabras: con una más, hay que rehacerlos. */
	quitarEnlaces() {
		if (!this.construido) {
			return;
		}
		this.nodos().forEach(n => { n.fallo = null; n.salida = null; });
		this.construido = false;
		this.paso('agregar.caducan');
	}

	bajarPorLoCompartido(palabra) {
		let letras = 0;
		while (letras < palabra.length && this.hijoPor(this.actual, palabra[letras])) {
			this.actual = this.hijoPor(this.actual, palabra[letras]);
			letras++;
		}
		return letras;
	}

	contarComienzo(palabra, compartidas, largo) {
		const clave = compartidas === 0 ? 'agregar.desdeCero' : compartidas === largo ? 'agregar.yaHayCamino' : 'agregar.comparte';
		this.paso(clave, { palabra, nodo: this.nombrar(this.actual) }, { activo: [this.actual] });
	}

	crearHijo(letra) {
		const padre = this.actual;
		const hijo = this.nodo(padre.texto + letra, letra);
		padre.hijos.push(hijo);
		padre.hijos.sort(porLetra);
		this.actual = hijo;
		this.contar('creados');
		this.paso('agregar.crea', { padre: this.nombrar(padre), letra: entreComillas(letra), nodo: this.nombrar(hijo) }, { nuevo: [hijo] });
	}

	// ---- Fase 2: los enlaces, por niveles -------------------------------------------

	enlazar() {
		if (this.raiz.hijos.length === 0) {
			this.paso('enlazar.vacio');
			return;
		}
		if (this.construido) {
			this.paso('enlazar.yaEstan');
			return;
		}
		this.cola = [];
		this.paso('enlazar.inicio', {}, { activo: [this.raiz] });
		this.enlazarPrimerNivel();
		while (this.cola.some(n => n.hijos.length > 0)) {
			this.atender(this.cola.shift());
		}
		if (this.cola.length > 0) {
			const datos = { cuantos: this.cola.length, nodos: this.cola.map(n => this.nombrar(n)) };
			this.cola = [];
			this.paso('enlazar.sinHijos', datos);
		}
		this.construido = true;
		this.paso('enlazar.fin');
		this.soltar();
	}

	enlazarPrimerNivel() {
		const primeros = this.raiz.hijos;
		const datos = { cuantos: primeros.length, nodos: primeros.map(n => this.nombrar(n)) };
		primeros.forEach(n => { n.fallo = this.raiz; });
		this.contar('enlaces', primeros.length);
		this.paso('enlazar.unaLetra', datos, { activo: primeros });
		this.cola = [...primeros];
		this.paso('enlazar.cola', datos, { frontera: primeros });
	}

	/** Un nodo sale de la cola, entran sus hijos y se les pone el enlace de fallo. */
	atender(padre) {
		const nodo = this.nombrar(padre);
		if (padre.hijos.length === 0) {
			this.paso('enlazar.hoja', { nodo }, { activo: [padre] });
			return;
		}
		this.cola.push(...padre.hijos);
		this.paso('enlazar.saca', { nodo, cuantos: padre.hijos.length, hijos: padre.hijos.map(h => this.nombrar(h)) }, { activo: [padre], frontera: padre.hijos });
		for (const hijo of padre.hijos) {
			this.buscarFallo(padre, hijo);
			this.buscarSalida(hijo);
		}
	}

	buscarFallo(padre, hijo) {
		const datos = { nodo: this.nombrar(hijo), padre: this.nombrar(padre), letra: entreComillas(hijo.letra) };
		let prueba = padre.fallo;
		this.paso('enlazar.desde', { ...datos, prueba: this.nombrar(prueba) }, { activo: [hijo], comparando: [prueba, enlaceFallo(padre)] });
		while (prueba !== this.raiz && !this.hijoPor(prueba, hijo.letra)) {
			const anterior = prueba;
			prueba = prueba.fallo;
			this.contar('saltos');
			this.paso('enlazar.salta', { ...datos, anterior: this.nombrar(anterior), prueba: this.nombrar(prueba) }, { activo: [hijo], comparando: [prueba, enlaceFallo(anterior)] }, { respuesta: 1 });
		}
		const destino = this.hijoPor(prueba, hijo.letra);
		hijo.fallo = destino || this.raiz;
		this.contar('enlaces');
		const pregunta = this.preguntar(...[hijo.fallo, prueba, padre, this.raiz].map(n => `A ${this.nombrar(n).texto}`));
		if (destino) {
			this.paso('enlazar.pone', { ...datos, prueba: this.nombrar(prueba), destino: this.nombrar(destino) }, { activo: [hijo, enlaceFallo(hijo)], encontrado: [destino] }, pregunta);
		}
		else {
			this.paso('enlazar.aRaiz', datos, { activo: [hijo], comparando: [this.raiz] }, pregunta);
		}
	}

	/** La palabra más cercana siguiendo enlaces de fallo. Si no hay ninguna, no se pone. */
	buscarSalida(nodo) {
		const { fallo } = nodo;
		nodo.salida = fallo.fin ? fallo : fallo.salida;
		if (!nodo.salida) {
			return;
		}
		const datos = { nodo: this.nombrar(nodo), fallo: this.nombrar(fallo), salida: this.nombrar(nodo.salida) };
		this.paso(fallo.fin ? 'enlazar.salida' : 'enlazar.salidaHeredada', datos, { activo: [nodo, enlaceSalida(nodo)], encontrado: [nodo.salida] });
	}

	// ---- Fase 3: leer un texto --------------------------------------------------------

	buscar({ texto }) {
		if (!this.construido) {
			this.paso(this.raiz.hijos.length === 0 ? 'buscar.sinPalabras' : 'buscar.sinEnlaces');
			return;
		}
		this.texto = texto;
		this.actual = this.raiz;
		this.paso('buscar.inicio', { texto: entreComillas(texto) }, { activo: [this.raiz] });
		for (const letra of texto) {
			this.retroceder(letra);
			this.leer(letra);
			this.apuntarPalabras();
		}
		const total = this.apariciones.length;
		this.paso(total > 0 ? 'buscar.fin' : 'buscar.ninguna', { total, letras: texto.length });
		this.soltar();
	}

	/** Mientras la letra no encaje se siguen enlaces de fallo, sin avanzar en el texto. */
	retroceder(letra) {
		while (this.actual !== this.raiz && !this.hijoPor(this.actual, letra)) {
			const anterior = this.actual;
			this.actual = anterior.fallo;
			this.contar('saltos');
			const datos = { nodo: this.nombrar(anterior), letra: entreComillas(letra), destino: this.nombrar(this.actual) };
			const aLaRaiz = this.actual === this.raiz ? [] : ['Volver a la raíz y probar la misma letra'];
			const pregunta = this.preguntar('Ir a {destino} y probar la misma letra', 'Ir a {destino} y pasar a la letra siguiente', ...aLaRaiz);
			this.paso('buscar.falla', datos, { activo: [this.actual, enlaceFallo(anterior)], comparando: [this.casillaDe(this.leidas)] }, pregunta);
		}
	}

	leer(letra) {
		const anterior = this.actual;
		const siguiente = this.hijoPor(anterior, letra);
		const casilla = this.casillaDe(this.leidas);
		this.leidas++;
		this.contar('letras');
		if (!siguiente) {
			this.paso('buscar.nada', { letra: entreComillas(letra) }, { activo: [this.raiz], descartado: [casilla] });
			return;
		}
		this.actual = siguiente;
		this.paso('buscar.avanza', { anterior: this.nombrar(anterior), letra: entreComillas(letra), nodo: this.nombrar(siguiente) }, { activo: [siguiente, rama(anterior, siguiente), casilla] });
	}

	/** Todas las palabras que terminan en la última letra leída, de la más larga a la más corta. */
	apuntarPalabras() {
		const { actual } = this;
		const datos = { nodo: this.nombrar(actual), puesto: this.leidas };
		if (actual.fin) {
			const aparicion = this.apuntar(actual);
			this.paso('buscar.propia', datos, { encontrado: [actual, aparicion] });
		}
		for (let desde = actual; desde.salida; desde = desde.salida) {
			const { salida } = desde;
			const aparicion = this.apuntar(salida);
			const sorpresa = desde === actual && !actual.fin;
			const pregunta = sorpresa ? this.preguntar('Apuntar {salida}, que también termina aquí', 'Nada: {nodo} no es una palabra guardada', 'Apuntar {nodo}') : {};
			this.paso(sorpresa ? 'buscar.soloSalida' : 'buscar.salida', { ...datos, desde: this.nombrar(desde), salida: this.nombrar(salida) }, { activo: [actual, enlaceSalida(desde)], encontrado: [salida, aparicion] }, pregunta);
		}
	}

	apuntar(nodo) {
		const aparicion = { id: this.id('v'), v: nodo.texto, inicio: this.leidas - nodo.texto.length, fin: this.leidas, desde: `/${nodo.id}` };
		this.apariciones.push(aparicion);
		this.contar('apariciones');
		return aparicion;
	}

	casillaDe(puesto) {
		return `letra[${puesto}]`;
	}

	// ---- Consultas ----------------------------------------------------------------------

	vaciar() {
		this.crear();
		this.paso('vaciar', {}, { activo: [this.raiz] });
	}

	/** Todos los nodos, cada uno antes que sus hijos. */
	nodos(desde = this.raiz) {
		return [desde, ...desde.hijos.flatMap(h => this.nodos(h))];
	}

	nodoDe(texto) {
		return this.nodos().find(n => n.texto === texto);
	}

	palabras() {
		return this.nodos().filter(n => n.fin).map(n => n.texto);
	}

	describir() {
		const palabras = this.palabras();
		if (palabras.length === 0) {
			return 'Ninguna palabra guardada todavía.';
		}
		const enlaces = this.construido ? 'puestos' : this.nodos().some(n => n.fallo) ? 'a medio poner' : 'sin poner';
		const vistas = this.apariciones.length > 0 ? ` Encontradas en «${this.texto}»: ${this.apariciones.map(a => a.v).join(', ')}.` : '';
		return `Palabras: ${palabras.join(', ')}. Enlaces de fallo: ${enlaces}.${vistas}`;
	}
}
