import { Modelo } from '../../../nucleo/modelo.js';

/** Casillas seguidas a partir de las que se señala un racimo. */
const RACIMO = 4;

export const esClave = casilla => Boolean(casilla) && !casilla.lapida;
const divisorComun = (a, b) => (b === 0 ? a : divisorComun(b, a % b));

/**
 * Tabla hash en la que todas las claves viven en el propio arreglo. Cada casilla
 * es null (nunca usada), una clave o una lápida (hubo una clave y se borró).
 *
 * Lo único que cambia entre variantes es cuánto se avanza en cada intento:
 * avance(clave, t). Lo demás, buscar, insertar y eliminar, es común.
 */
class HashAbierto extends Modelo {
	crear({ casillas = 11 } = {}) {
		this.casillas = Array(casillas).fill(null);
		// La clave en curso y las casillas que lleva miradas, en orden.
		this.viaje = null;
		// Las que esperan para entrar. Al colocar una, su hueco se queda vacío.
		this.pendientes = [];
	}

	get m() {
		return this.casillas.length;
	}

	get claves() {
		return this.casillas.filter(esClave);
	}

	get lapidas() {
		return this.casillas.filter(c => c?.lapida).length;
	}

	/** Casillas que cuentan para saber si la tabla va llena. Las lápidas también alargan las búsquedas. */
	get usadas() {
		return this.claves.length + this.lapidas;
	}

	// ---- El camino de una clave -----------------------------------------------

	naturalDe(clave) {
		return clave % this.m;
	}

	casillaEn(clave, t) {
		return (this.naturalDe(clave) + this.avance(clave, t)) % this.m;
	}

	/** Casillas por las que pasa una clave ya guardada, hasta llegar a la suya. */
	caminoDe(dato) {
		const paradas = [];
		for (let t = 0; t < this.m; t++) {
			const i = this.casillaEn(dato.v, t);
			paradas.push(i);
			if (this.casillas[i] === dato) {
				return paradas;
			}
		}
		return null;
	}

	/** ¿Se llega hasta la clave sin toparse antes con una casilla vacía? */
	seEncuentra(dato) {
		const camino = this.caminoDe(dato);
		return camino !== null && camino.every(i => this.casillas[i] !== null);
	}

	// ---- Sondear --------------------------------------------------------------

	/** Prepara el viaje de una clave y cuenta cuál es su casilla natural. */
	partir(dato, papel) {
		const natural = this.naturalDe(dato.v);
		this.viaje = { dato, papel, natural, salto: this.avance(dato.v, 1), paradas: [], fase: 'natural', vuelta: false, lapida: null };
		this.contar('calculos');
		const respuesta = this.candidatas(natural, Math.floor(dato.v / this.m), dato.v % 10);
		this.paso('natural', { clave: dato, m: this.m, i: natural, ultima: this.m - 1 }, { activo: ['resto', `t[${natural}]`] }, { respuesta });
	}

	/**
	 * Mira casillas hasta dar con la clave, con una vacía o con ninguna nueva.
	 * Devuelve { como: 'igual' | 'vacia' | 'agotado', i, pregunta }.
	 */
	sondear() {
		const { dato: clave, papel } = this.viaje;
		const tope = this.alcance(clave.v);
		for (let t = 0; t < tope; t++) {
			const pregunta = this.mover(t);
			const i = this.viaje.paradas[t];
			const hay = this.casillas[i];
			if (hay === null) {
				return { como: 'vacia', i, pregunta };
			}
			if (hay.lapida) {
				this.verLapida(i);
				continue;
			}
			if (hay.v === clave.v) {
				return { como: 'igual', i };
			}
			const recienLlegada = t > 0 && this.viaje.vuelta === t;
			const texto = t === 0 ? (papel === 'entra' ? 'sondeo.choca' : 'sondeo.otra') : recienLlegada ? 'sondeo.ocupada' : `${this.nombre}.ocupada`;
			this.paso(texto, { ...this.datosDe(t), otra: hay }, { comparando: [hay] }, pregunta);
		}
		return { como: 'agotado' };
	}

	/** Lleva la clave a su intento t. Devuelve la pregunta que toca hacer antes, si la hay. */
	mover(t) {
		const { viaje } = this;
		if (t === 1) {
			this.prepararSaltos();
		}
		const pregunta = t > 0 ? this.preguntar(t) : {};
		const datos = this.datosDe(t);
		viaje.paradas.push(datos.i);
		viaje.fase = t > 0 ? 'sondeo' : 'natural';
		this.contar('sondeos');
		if (datos.suma < this.m || viaje.vuelta) {
			return pregunta;
		}
		viaje.vuelta = t;
		this.paso(`${this.nombre}.vuelta`, datos, { activo: [`t[${datos.i}]`] }, pregunta);
		return {};
	}

	prepararSaltos() {}

	datosDe(t) {
		const { dato: clave, natural, salto } = this.viaje;
		const avance = this.avance(clave.v, t);
		return { clave, natural, salto, avance, n: t + 1, t, m: this.m, suma: natural + avance, i: (natural + avance) % this.m, antes: this.viaje.paradas[t - 1], ultima: this.m - 1 };
	}

	preguntar(t) {
		const { i, natural, avance, antes } = this.datosDe(t);
		return { respuesta: this.candidatas(i, (antes + 1) % this.m, (antes + avance) % this.m, (natural + t) % this.m) };
	}

	/** Opciones de una pregunta sobre casillas: la buena y dos despistes típicos. */
	candidatas(buena, ...despistes) {
		const posibles = [buena, ...despistes, (buena + 1) % this.m, (buena + 2) % this.m].filter(c => c < this.m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(c => `En la ${c}`) };
	}

	verLapida(i) {
		const { viaje } = this;
		const clave = viaje.dato;
		if (viaje.papel !== 'entra') {
			this.paso('buscar.lapida', { clave, i }, { activo: [`t[${i}]`] }, { respuesta: 0 });
		}
		else if (viaje.lapida === null) {
			viaje.lapida = i;
			this.paso('insertar.lapida', { clave, i }, { activo: [`t[${i}]`] }, { respuesta: 1 });
		}
		else {
			this.paso('insertar.otraLapida', { i, lapida: viaje.lapida }, { activo: [`t[${i}]`] });
		}
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		const { usadas } = this;
		this.partir(this.dato(clave), 'entra');
		const fin = this.sondear();
		if (fin.como === 'igual') {
			const igual = this.casillas[fin.i];
			this.paso('insertar.repetida', { clave: igual, i: fin.i }, { encontrado: [igual] });
		}
		else if (this.entrar(fin)) {
			this.valorar(usadas);
		}
		this.terminar();
	}

	/** Guarda la clave donde ha acabado el sondeo. Devuelve false si no hay sitio. */
	entrar({ como, i, pregunta }) {
		const { dato: clave, lapida, paradas } = this.viaje;
		const n = paradas.length;
		if (lapida !== null) {
			this.paso(como === 'vacia' ? 'insertar.noEstaba' : 'insertar.todasVistas', { clave, i, lapida }, { activo: [`t[${lapida}]`] });
			this.casillas[lapida] = clave;
			this.paso('insertar.reutiliza', { clave, lapida }, { nuevo: [clave] });
			return true;
		}
		if (como === 'agotado') {
			const libres = this.m - this.claves.length;
			this.paso(libres === 0 ? 'insertar.llena' : `${this.nombre}.sinSitio`, { clave, libres, salto: this.viaje.salto, m: this.m, vistas: n }, { descartado: [clave] });
			return false;
		}
		this.casillas[i] = clave;
		this.paso(n === 1 ? 'insertar.directa' : 'insertar.libre', { clave, i, n, antes: paradas.at(-2) }, { nuevo: [clave] }, pregunta);
		return true;
	}

	/** Lo que conviene comentar después de insertar. Cada variante, lo suyo. */
	valorar() {}

	/** Con la tabla muy llena, avisa la primera vez que se pasa del límite. */
	avisarCarga(antes, limite) {
		const { usadas } = this;
		if (antes <= limite && usadas > limite) {
			this.paso(this.nombre === 'cuadratica' ? 'carga.mitad' : 'carga.alta', { usadas, m: this.m });
		}
	}

	// ---- Insertar varias ------------------------------------------------------

	cargar({ claves }) {
		const datos = claves.map(v => this.dato(v));
		this.pendientes = [...datos];
		this.paso('cargar.inicio', { cuantas: datos.length });
		let intentos = 0;
		datos.forEach((dato, k) => {
			this.pendientes[k] = null;
			const { como, i, n } = this.colocar(dato);
			intentos += n;
			const guardada = esClave(this.casillas[i]) ? this.casillas[i] : dato;
			this.paso(`cargar.${como}`, { clave: guardada, natural: this.viaje.natural, i, n }, { [{ repetida: 'encontrado', sinSitio: 'descartado' }[como] || 'nuevo']: [guardada] });
		});
		this.pendientes = [];
		this.viaje = null;
		this.paso('cargar.fin', { cuantas: datos.length, intentos, guardadas: this.claves.length, m: this.m });
	}

	/** Mete una clave sin contar los pasos. Deja a la vista por dónde ha pasado. */
	colocar(dato) {
		const { grabador } = this;
		this.grabador = null;
		try {
			this.partir(dato, 'entra');
			const fin = this.sondear();
			const n = this.viaje.paradas.length;
			this.viaje.fase = 'natural';
			if (fin.como === 'igual') {
				return { como: 'repetida', i: fin.i, n };
			}
			if (!this.entrar(fin)) {
				return { como: 'sinSitio', i: null, n };
			}
			const como = this.viaje.lapida !== null ? 'lapida' : n === 1 ? 'directa' : 'entra';
			return { como, i: this.casillas.indexOf(dato), n };
		}
		finally {
			this.grabador = grabador;
		}
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		const i = this.localizar(clave, 'se busca');
		if (i !== null) {
			const n = this.viaje.paradas.length;
			this.paso(n === 1 ? 'buscar.primera' : 'buscar.si', { clave: this.casillas[i], i, n }, { encontrado: [this.casillas[i]] });
		}
		this.terminar();
	}

	/** Sigue el camino de la clave. Devuelve su casilla, o null después de contar que no está. */
	localizar(clave, papel) {
		this.partir(this.dato(clave), papel);
		const { como, i } = this.sondear();
		if (como === 'igual') {
			return i;
		}
		const { dato, paradas } = this.viaje;
		if (como === 'vacia') {
			this.paso('buscar.vacia', { clave: dato, i }, { activo: [`t[${i}]`] }, { respuesta: 0 });
		}
		else {
			this.paso('buscar.agotado', { clave: dato, n: paradas.length });
		}
		return null;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.localizar(clave, 'se elimina');
		if (i !== null) {
			this.paso('eliminar.esta', { clave: this.casillas[i], i }, { borrar: [this.casillas[i]] });
			this.quitar(i);
		}
		this.terminar();
	}

	/** Primero deja la casilla vacía, para que se vea qué se rompe; después pone la lápida. */
	quitar(i) {
		const clave = { texto: this.casillas[i].v };
		this.casillas[i] = null;
		const otra = this.claves.find(d => !this.seEncuentra(d));
		this.viaje = null;
		if (otra) {
			this.viaje = { dato: otra, natural: this.naturalDe(otra.v), salto: this.avance(otra.v, 1), paradas: this.caminoDe(otra), fase: null };
			this.paso('eliminar.hueco', { clave, i, otra }, { error: [`t[${i}]`], comparando: [otra] }, { respuesta: 1 });
		}
		this.casillas[i] = { lapida: true };
		this.paso(otra ? 'eliminar.lapida' : 'eliminar.lapidaSola', { clave, i, otra }, { activo: [`t[${i}]`] });
	}

	vaciar() {
		this.casillas = Array(this.m).fill(null);
		this.paso('vaciar');
	}

	terminar() {
		this.viaje = null;
	}

	describir() {
		const { claves, lapidas, m } = this;
		if (claves.length + lapidas === 0) {
			return `Tabla de ${m} casillas, todas vacías.`;
		}
		const usadas = this.casillas.flatMap((c, i) => (c ? [`${i}: ${c.lapida ? 'lápida' : c.v}`] : []));
		return `Tabla de ${m} casillas. Claves: ${claves.length}. Lápidas: ${lapidas}. ${usadas.join(', ')}.`;
	}
}

/** Si la casilla está ocupada, se prueba la siguiente. */
export class SondeoLineal extends HashAbierto {
	crear({ casillas = 11, borrado = 'lapida' } = {}) {
		super.crear({ casillas });
		this.borrado = borrado;
		// { desde, largo } solo mientras se señala.
		this.racimo = null;
		// La casilla que se ha quedado vacía al eliminar sin lápidas.
		this.hueco = null;
	}

	get nombre() {
		return 'lineal';
	}

	avance(clave, t) {
		return t;
	}

	alcance() {
		return this.m;
	}

	/** «La siguiente» no tiene misterio, salvo al llegar al final de la tabla. */
	preguntar(t) {
		return this.datosDe(t).suma === this.m ? super.preguntar(t) : {};
	}

	valorar(usadas) {
		const { dato, paradas } = this.viaje;
		const racimo = this.racimoDe(this.casillas.indexOf(dato));
		if (paradas.length > 1 && racimo.largo >= RACIMO && racimo.largo < this.m) {
			this.racimo = racimo;
			this.paso('lineal.racimo', { largo: racimo.largo });
			this.racimo = null;
		}
		this.avisarCarga(usadas, 0.7 * this.m);
	}

	/** El tramo de casillas usadas que rodea a una, contando la vuelta por el final. */
	racimoDe(i) {
		let desde = i;
		let largo = 1;
		while (largo < this.m && this.casillas[(desde + this.m - 1) % this.m]) {
			desde = (desde + this.m - 1) % this.m;
			largo++;
		}
		while (largo < this.m && this.casillas[(desde + largo) % this.m]) {
			largo++;
		}
		return { desde, largo };
	}

	// ---- Eliminar sin lápidas -------------------------------------------------

	quitar(i) {
		if (this.borrado === 'lapida') {
			super.quitar(i);
			return;
		}
		const clave = { texto: this.casillas[i].v };
		this.casillas[i] = null;
		this.viaje = null;
		this.hueco = i;
		this.paso('atras.hueco', { clave, i }, { activo: [`t[${i}]`] });
		this.cerrarHueco();
		this.hueco = null;
	}

	/**
	 * Recorre lo que queda del racimo. Una clave retrocede al hueco solo si ya
	 * pasó por él al entrar, es decir, si su casilla natural no está después.
	 */
	cerrarHueco() {
		for (let k = 1, j = (this.hueco + 1) % this.m; k < this.m; k++, j = (j + 1) % this.m) {
			const otra = this.casillas[j];
			if (otra === null) {
				this.paso('atras.fin', { j, hueco: this.hueco }, { activo: [`t[${j}]`] });
				return;
			}
			const { hueco, m } = this;
			const natural = this.naturalDe(otra.v);
			const seQueda = (natural - hueco - 1 + m) % m < (j - hueco + m) % m;
			if (!seQueda) {
				this.casillas[hueco] = otra;
				this.casillas[j] = null;
				this.contar('movimientos');
				this.hueco = j;
			}
			this.paso(seQueda ? 'atras.queda' : 'atras.mueve', { otra, natural, j, hueco }, { [seQueda ? 'comparando' : 'activo']: [otra] }, { respuesta: seQueda ? 1 : 0 });
		}
		this.paso('atras.vuelta');
	}

	// ---- Quitar las lápidas ---------------------------------------------------

	limpiar() {
		const { claves, lapidas } = this;
		if (lapidas === 0) {
			this.paso('limpiar.nada');
			return;
		}
		this.casillas = Array(this.m).fill(null);
		if (claves.length > 0) {
			this.pendientes = [...claves];
			this.paso('limpiar.saca', { cuantas: claves.length });
		}
		claves.forEach((dato, k) => {
			this.pendientes[k] = null;
			const { i, n } = this.colocar(dato);
			this.paso('limpiar.vuelve', { clave: dato, i, n }, { nuevo: [dato] });
		});
		this.pendientes = [];
		this.terminar();
		this.paso('limpiar.fin', { lapidas });
	}
}

/** En el intento t se avanza t × t casillas desde la natural. */
export class SondeoCuadratico extends HashAbierto {
	get nombre() {
		return 'cuadratica';
	}

	avance(clave, t) {
		return t * t;
	}

	/** Aquí el límite avisa de que puede faltar sitio, y una lápida es un sitio. */
	get usadas() {
		return this.claves.length;
	}

	/** A partir de la mitad se repiten: t y m − t llevan a la misma casilla. */
	alcance() {
		return Math.floor(this.m / 2) + 1;
	}

	preguntar(t) {
		return t > 1 ? super.preguntar(t) : {};
	}

	valorar(usadas) {
		const { dato, natural, paradas } = this.viaje;
		const otras = paradas.slice(0, -1).map(i => this.casillas[i]).filter(c => esClave(c) && c !== dato && this.naturalDe(c.v) === natural);
		if (otras.length > 1) {
			this.paso('cuadratica.senda', { clave: dato, otras, natural }, { comparando: otras });
		}
		this.avisarCarga(usadas, this.m / 2);
	}
}

/** Una segunda cuenta decide de cuánto en cuánto salta cada clave. */
export class DobleHash extends HashAbierto {
	get nombre() {
		return 'doble';
	}

	saltoDe(clave) {
		return 1 + (clave % (this.m - 1));
	}

	avance(clave, t) {
		return t * this.saltoDe(clave);
	}

	/** Si el salto y el tamaño comparten divisor, se vuelve pronto a la primera. */
	alcance(clave) {
		return this.m / divisorComun(this.saltoDe(clave), this.m);
	}

	/** La segunda cuenta solo hace falta si la casilla natural no ha servido. */
	prepararSaltos() {
		const { dato: clave, salto } = this.viaje;
		this.viaje.fase = 'salto';
		this.contar('calculos');
		this.paso('doble.salto', { clave, menos: this.m - 1, resto: salto - 1, salto }, { activo: ['salto'] });
	}

	valorar(usadas) {
		const { dato, natural, salto, paradas } = this.viaje;
		const otra = this.claves.find(d => d !== dato && this.naturalDe(d.v) === natural && this.casillas[natural] !== d && this.saltoDe(d.v) !== salto);
		if (paradas.length > 1 && otra) {
			this.paso('doble.caminos', { clave: dato, otra, natural, salto, suSalto: this.saltoDe(otra.v) }, { comparando: [otra] });
		}
		this.avisarCarga(usadas, 0.7 * this.m);
	}
}
