import { Modelo } from '../../../nucleo/modelo.js';
import { compararLetras, entreComillas, leer } from '../../_comun/palabras.js';

/** Señala dónde acaba el texto. Va antes que cualquier letra del alfabeto. */
export const MARCA = '$';

// Las cuatro cosas que pueden pasar al seguir un trozo desde un nodo. Son también
// el orden de las opciones cuando se pregunta.
const [ENTERA, SEPARA, CORTA, FALTA] = [0, 1, 2, 3];

/**
 * Árbol de sufijos: el trie de sufijos sin nodos de paso. Cada nodo guarda la rama
 * que llega a él, y de la rama solo dos posiciones del texto, nunca las letras:
 * { id, tira, desde, hasta, posicion, hijos }. Las hojas llevan en «posicion» dónde
 * empieza su sufijo. «tira» da nombre a las letras en el dibujo: al partir una rama,
 * las dos mitades lo conservan y cada letra sigue siendo la misma.
 */
export class ArbolDeSufijos extends Modelo {
	crear() {
		this.texto = [];
		this.raiz = this.nodo();
		this.soltar();
	}

	nodo({ desde = 0, hasta = -1, posicion = null, tira = this.id('t'), hijos = [] } = {}) {
		return { id: this.id(), tira, desde, hasta, posicion, hijos };
	}

	// ---- Lo que se tiene entre manos ----------------------------------------------

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.sufijo = null;
		this.trozo = null;
		this.volverALaRaiz();
		this.zona = null;
		this.apariciones = null;
		this.medidas = false;
		this.desplegado = false;
	}

	volverALaRaiz() {
		this.leidas = 0;
		this.camino = [this.raiz];
		this.parcial = null;
	}

	/** Las letras que se están siguiendo: un trozo escrito aparte o un final del propio texto. */
	get letras() {
		return this.trozo ?? this.texto.slice(this.sufijo);
	}

	get actual() {
		return this.camino.at(-1);
	}

	get escrito() {
		return entreComillas(leer(this.letras));
	}

	/** El texto tal y como lo escribió el alumno, sin la marca. */
	get original() {
		return entreComillas(leer(this.texto.slice(0, -1)));
	}

	/** El punto al que se ha llegado, que puede estar a mitad de una rama. */
	nombrarPunto() {
		const { parcial } = this;
		const id = parcial ? idLetra(parcial.rama, parcial.rama.desde + parcial.dentro - 1) : this.actual.id;
		return this.leidas === 0 ? { texto: 'la raíz', id } : entreComillas(leer(this.letras.slice(0, this.leidas)), id);
	}

	letrasDe(rama) {
		return this.texto.slice(rama.desde, rama.hasta + 1);
	}

	nombrarRama(rama) {
		return entreComillas(leer(this.letrasDe(rama)), idTira(rama));
	}

	/** Las letras del árbol que se han recorrido hasta ahora. */
	recorridas() {
		const enteras = this.camino.slice(1).flatMap(rama => idsDeLetras(rama));
		return this.parcial ? [...enteras, ...idsDeLetras(this.parcial.rama, this.parcial.dentro)] : enteras;
	}

	// ---- Avanzar por una rama --------------------------------------------------------

	/** La rama que empieza por la letra que toca, y cuántas letras seguidas coinciden. */
	mirarRama() {
		const toca = this.letras[this.leidas];
		const rama = this.actual.hijos.find(h => this.texto[h.desde].v === toca.v);
		if (!rama) {
			return { rama: null, iguales: 0 };
		}
		const letras = this.letrasDe(rama);
		const distinta = letras.findIndex((letra, i) => letra.v !== this.letras[this.leidas + i]?.v);
		return { rama, iguales: distinta < 0 ? letras.length : distinta };
	}

	/** Avanza lo que coincide. Devuelve si se ha recorrido la rama entera. */
	pasar(rama, iguales) {
		this.leidas += iguales;
		if (iguales < largoDe(rama)) {
			this.parcial = { rama, dentro: iguales };
			return false;
		}
		this.camino = [...this.camino, rama];
		return true;
	}

	// ---- Construir ------------------------------------------------------------------

	construir({ texto }) {
		this.raiz = this.nodo();
		this.soltar();
		this.texto = [...texto, MARCA].map(letra => this.dato(letra));
		this.paso('construir.inicio', { texto: this.original }, { nuevo: [this.texto.at(-1)] });
		this.texto.forEach((_, i) => this.guardarSufijo(i));
		this.soltar();
		this.paso('construir.fin', { letras: this.texto.length - 1, hojas: this.texto.length, nodos: this.caminos().length });
	}

	guardarSufijo(posicion) {
		this.sufijo = posicion;
		this.volverALaRaiz();
		const datos = { posicion, sufijo: this.escrito };
		if (posicion === 0) {
			this.colgar('construir.primero', datos);
			return;
		}
		this.seguirLoQueHaya();
		const { rotulos, respuesta } = this.opcionesComun();
		if (this.leidas === 0) {
			const soloMarca = this.letras.length === 1;
			this.colgar(soloMarca ? 'construir.soloMarca' : 'construir.entero', { ...datos, ...rotulos }, { respuesta });
			return;
		}
		const enElTexto = this.letras.slice(0, this.leidas);
		this.paso('construir.comparte', { ...datos, ...rotulos, comun: this.nombrarPunto() }, { visitado: [...this.recorridas(), ...enElTexto] }, { respuesta });
		if (this.parcial) {
			this.partir();
			this.colgar('construir.cuelgaNuevo', datos);
		}
		else {
			this.colgar('construir.cuelga', { ...datos, comun: this.nombrarPunto() }, { respuesta: 0 });
		}
	}

	/** Recorre la parte del sufijo que ya tiene camino. La marca asegura que siempre falta algo. */
	seguirLoQueHaya() {
		let sigue = true;
		while (sigue) {
			const { rama, iguales } = this.mirarRama();
			sigue = rama !== null && this.pasar(rama, iguales);
		}
		this.contar('letras', this.leidas + 1);
	}

	/** Corta la rama justo donde se ha quedado el sufijo y pone un nodo en el corte. */
	partir() {
		const { rama, dentro } = this.parcial;
		const corte = rama.desde + dentro;
		const [sigueRama, sigueSufijo] = [this.texto[corte], this.letras[this.leidas]];
		const datos = { rama: { texto: this.nombrarRama(rama).texto }, otra: entreComillas(sigueRama.v), letra: entreComillas(sigueSufijo.v), resto: entreComillas(leer(this.letras.slice(this.leidas))) };
		const medio = this.nodo({ tira: rama.tira, desde: rama.desde, hasta: corte - 1, hijos: [rama] });
		rama.desde = corte;
		this.actual.hijos = this.actual.hijos.map(h => (h === rama ? medio : h));
		this.camino = [...this.camino, medio];
		this.parcial = null;
		this.contar('creados');
		this.contar('partidas');
		this.paso('construir.parte', { ...datos, primera: this.nombrarRama(medio), segunda: this.nombrarRama(rama) }, { nuevo: [medio] }, { respuesta: 1 });
	}

	/** Una sola rama con todo lo que falta. En la hoja se apunta dónde empieza el sufijo. */
	colgar(clave, datos, extra) {
		const resto = entreComillas(leer(this.letras.slice(this.leidas)));
		const hoja = this.nodo({ desde: this.sufijo + this.leidas, hasta: this.texto.length - 1, posicion: this.sufijo });
		this.actual.hijos = [...this.actual.hijos, hoja].sort((a, b) => compararLetras(this.texto[a.desde].v, this.texto[b.desde].v));
		this.camino = [...this.camino, hoja];
		this.leidas = this.letras.length;
		this.contar('creados');
		this.paso(clave, { ...datos, resto }, { nuevo: [hoja, `${hoja.id}.sale`, `${hoja.id}.llega`] }, extra);
	}

	// ---- Preguntas con opciones que dependen del momento ------------------------------

	/** Tres respuestas creíbles para «¿qué parte tiene ya camino?», de menos a más letras. */
	opcionesComun() {
		const { leidas, letras } = this;
		const posibles = [leidas, leidas + 1, leidas - 1, leidas + 2, leidas - 2].filter(n => n >= 0 && n <= letras.length).slice(0, 3).sort((a, b) => a - b);
		return opciones(posibles.map(n => (n === 0 ? 'Ninguna' : entreComillas(leer(letras.slice(0, n))))), posibles.indexOf(leidas));
	}

	/** Entre las opciones va el error típico: contar las ramas en lugar de las hojas. */
	opcionesVeces(veces, ramas) {
		const posibles = [...new Set([veces, ramas, veces + 1, veces - 1, veces + 2])].filter(n => n > 0).slice(0, 3).sort((a, b) => a - b);
		return opciones(posibles, posibles.indexOf(veces));
	}

	// ---- Buscar y contar ----------------------------------------------------------------

	buscar({ trozo }) {
		if (this.empezarTrozo(trozo, 'buscar.inicio') && this.seguirTrozo()) {
			this.paso('buscar.si', { trozo: this.escrito, letras: this.leidas }, { encontrado: this.recorridas() });
		}
		this.soltar();
	}

	/** Cada hoja que hay después del trozo es una aparición. */
	contarApariciones({ trozo }) {
		if (this.empezarTrozo(trozo, 'contar.inicio') && this.seguirTrozo()) {
			this.zona = this.parcial?.rama ?? this.actual;
			const hojas = this.hojasDesde(this.zona);
			const { rotulos, respuesta } = this.opcionesVeces(hojas.length, this.zona.hijos.length);
			this.senalarApariciones(hojas, this.trozo.length);
			this.paso('contar.hojas', { trozo: this.escrito, veces: hojas.length, posiciones: this.apariciones.posiciones, ...rotulos }, { encontrado: hojas }, { respuesta });
		}
		this.soltar();
	}

	/** Prepara la búsqueda de un trozo. Devuelve false si todavía no hay texto. */
	empezarTrozo(trozo, clave) {
		if (this.texto.length === 0) {
			this.paso('vacio');
			return false;
		}
		this.trozo = [...trozo].map(letra => this.dato(letra));
		this.paso(clave, { trozo: this.escrito, texto: this.original }, { activo: [this.raiz] });
		return true;
	}

	/** Sigue las ramas que coinciden. Devuelve si se ha podido leer el trozo entero. */
	seguirTrozo() {
		while (this.leidas < this.trozo.length) {
			const final = this.seguirRama();
			if (final !== ENTERA) {
				return final === CORTA;
			}
		}
		return true;
	}

	seguirRama() {
		const { rama, iguales } = this.mirarRama();
		const toca = this.trozo[this.leidas];
		const datos = { nodo: this.nombrarPunto(), resto: entreComillas(leer(this.trozo.slice(this.leidas))), trozo: this.escrito };
		if (!rama) {
			this.contar('letras');
			this.paso('seguir.falta', { ...datos, letra: entreComillas(toca.v, toca.id) }, { activo: [this.actual], comparando: [toca] }, { respuesta: FALTA });
			return FALTA;
		}
		Object.assign(datos, { rama: this.nombrarRama(rama), iguales: entreComillas(leer(this.letrasDe(rama).slice(0, iguales))) });
		const entera = this.pasar(rama, iguales);
		this.contar('letras', iguales);
		if (entera) {
			this.paso('seguir.rama', { ...datos, siguiente: this.nombrarPunto() }, { activo: [rama], visitado: this.recorridas() }, { respuesta: ENTERA });
			return ENTERA;
		}
		if (this.leidas === this.trozo.length) {
			const leidas = this.recorridas();
			this.paso('seguir.corta', datos, { visitado: leidas.slice(0, -1), activo: leidas.slice(-1) }, { respuesta: CORTA });
			return CORTA;
		}
		this.contarSeparacion(datos);
		return SEPARA;
	}

	/** La rama y el trozo empezaban igual, pero ya no. */
	contarSeparacion(datos) {
		const { rama, dentro } = this.parcial;
		const [letra, sitio] = [this.trozo[this.leidas], rama.desde + dentro];
		const enRama = idLetra(rama, sitio);
		this.contar('letras');
		this.paso('seguir.separa', { ...datos, letra: entreComillas(letra.v, letra.id), otra: entreComillas(this.texto[sitio].v, enRama) }, { visitado: this.recorridas(), comparando: [letra, enRama] }, { respuesta: SEPARA });
	}

	senalarApariciones(hojas, largo) {
		this.apariciones = { posiciones: hojas.map(h => h.posicion).sort((a, b) => a - b), largo };
	}

	// ---- El trozo repetido más largo -----------------------------------------------------

	masRepetido() {
		if (this.texto.length === 0) {
			this.paso('vacio');
			return;
		}
		this.paso('repetido.inicio', { texto: this.original }, { activo: [this.raiz] });
		const candidatos = this.caminos().slice(1).filter(c => c.at(-1).hijos.length > 0);
		if (candidatos.length === 0) {
			this.paso('repetido.ninguno', {}, { activo: [this.raiz] });
			return;
		}
		this.paso('repetido.separan', { lista: candidatos.map(c => this.nombrarCamino(c)), cuantos: candidatos.length }, { frontera: candidatos.map(c => c.at(-1)) });
		this.elegirMasLargo(candidatos);
		this.soltar();
	}

	elegirMasLargo(candidatos) {
		const largo = Math.max(...candidatos.map(letrasHasta));
		const [mejor, ...otros] = candidatos.filter(c => letrasHasta(c) === largo);
		const hayMasCortos = candidatos.length > otros.length + 1;
		this.camino = mejor;
		this.medidas = true;
		const hojas = this.hojasDesde(this.actual);
		this.senalarApariciones(hojas, largo);
		const datos = { trozo: this.nombrarCamino(mejor), posiciones: this.apariciones.posiciones, cuantos: candidatos.length, largo, otros: otros.map(c => this.nombrarCamino(c)), iguales: otros.length };
		this.paso(otros.length > 0 ? 'repetido.empate' : 'repetido.fin', datos, { activo: [this.actual], encontrado: hojas }, hayMasCortos ? { respuesta: 1 } : {});
	}

	nombrarCamino(camino) {
		return entreComillas(this.leerCamino(camino), camino.at(-1).id);
	}

	// ---- Comparar con el trie de sufijos ---------------------------------------------------

	desplegar() {
		if (this.texto.length === 0) {
			this.paso('vacio');
			return;
		}
		const ramas = this.caminos().slice(1).map(c => c.at(-1));
		const nodos = ramas.length + 1;
		const total = 1 + ramas.reduce((suma, rama) => suma + largoDe(rama), 0);
		this.paso('desplegar.inicio', { nodos });
		this.desplegado = true;
		this.paso('desplegar.abre', { total, ahorro: total - nodos });
		this.desplegado = false;
		this.paso('desplegar.cierra', { nodos, ahorro: total - nodos });
	}

	// ---- Consultas ------------------------------------------------------------------------

	hojasDesde(nodo) {
		return nodo.posicion === null ? nodo.hijos.flatMap(h => this.hojasDesde(h)) : [nodo];
	}

	/** El camino desde la raíz hasta cada nodo, ella incluida. */
	caminos(camino = [this.raiz]) {
		return [camino, ...camino.at(-1).hijos.flatMap(h => this.caminos([...camino, h]))];
	}

	leerCamino(camino) {
		return leer(camino.slice(1).flatMap(rama => this.letrasDe(rama)));
	}

	describir() {
		return this.texto.length === 0 ? 'Solo está la raíz: todavía no hay texto.' : `Texto: ${leer(this.texto)}. Hojas: ${this.hojasDesde(this.raiz).length}. Nodos, con la raíz: ${this.caminos().length}.`;
	}
}

const largoDe = rama => rama.hasta - rama.desde + 1;
const letrasHasta = camino => camino.slice(1).reduce((suma, rama) => suma + largoDe(rama), 0);

/** Nombres con los que el dibujo reconoce una rama y la letra que va en cada posición del texto. */
export const idTira = rama => `${rama.tira}.desde${rama.desde}`;
export const idLetra = (rama, sitio) => `${rama.tira}.letra${sitio}`;
const idsDeLetras = (rama, cuantas = largoDe(rama)) => Array.from({ length: cuantas }, (_, i) => idLetra(rama, rama.desde + i));

/** Los rótulos van como datos del paso { op0, op1... } y la respuesta los usa como opciones. */
function opciones(lista, correcta) {
	const rotulos = Object.fromEntries(lista.map((r, i) => [`op${i}`, r]));
	return { rotulos, respuesta: { correcta, opciones: Object.keys(rotulos).map(op => `{${op}}`) } };
}
