import { Modelo } from '../../../nucleo/modelo.js';

/** Palabras que admite el dibujo. */
export const MAXIMO = 12;

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
const divisorComun = (a, b) => (b === 0 ? a : divisorComun(b, a % b));

/** Una cuenta con las letras. Antes de sumar cada una se multiplica, para que el orden cuente. */
const cuentaCon = (palabra, base) => [...palabra].reduce((total, letra) => (total * base + ALFABETO.indexOf(letra) + 1) % 1009, 0);

/**
 * Las posiciones que dan k funciones hash. No hacen falta k cuentas distintas:
 * con una se elige dónde empezar y con otra, de cuánto en cuánto saltar.
 *
 * El salto no comparte divisores con el tamaño, así que no repite posición.
 */
export function calcularPosiciones(palabra, tamano, funciones) {
	const inicio = cuentaCon(palabra, 31) % tamano;
	let salto = 1 + cuentaCon(palabra, 17) % (tamano - 1);
	while (divisorComun(salto, tamano) !== 1) {
		salto = 1 + salto % (tamano - 1);
	}
	return { inicio, salto, posiciones: Array.from({ length: funciones }, (_, i) => (inicio + i * salto) % tamano) };
}

/**
 * Lo común a los dos filtros: calcular las posiciones de una palabra y mirar si
 * alguna está a 0. En palabras se apunta lo que se ha añadido de verdad, solo
 * para poder contar cuándo acierta: el filtro no usa esa lista para decidir.
 */
class Filtro extends Modelo {
	crear({ tamano = 16, funciones = 3 } = {}) {
		this.casillas = Array(tamano).fill(0);
		this.funciones = funciones;
		this.palabras = [];
		// La palabra que se está tratando: { dato, posiciones, vamos }, con vamos = función por la que se va.
		this.actual = null;
		// Quién pasó antes por una posición: [{ palabra, posicion }].
		this.origen = [];
	}

	get tamano() {
		return this.casillas.length;
	}

	posicionesDe(palabra) {
		return calcularPosiciones(palabra, this.tamano, this.funciones).posiciones;
	}

	/** Las palabras añadidas que usan una posición. */
	usan(posicion) {
		return this.palabras.filter(d => this.posicionesDe(d.v).includes(posicion));
	}

	buscarAnadida(palabra) {
		return this.palabras.find(d => d.v === palabra);
	}

	/** Falsos positivos que cabe esperar de cada 100 consultas: (ocupadas / tamaño) elevado a las funciones. */
	get falsos() {
		const ocupadas = this.casillas.filter(c => c > 0).length;
		const cien = 100 * (ocupadas / this.tamano) ** this.funciones;
		return ocupadas === 0 ? 0 : cien < 1 ? 'menos de 1' : Math.round(cien);
	}

	// ---- Pasos comunes --------------------------------------------------------

	calcular(palabra) {
		const { inicio, salto, posiciones } = calcularPosiciones(palabra, this.tamano, this.funciones);
		const dato = this.dato(palabra);
		this.actual = { dato, posiciones, vamos: null };
		this.origen = [];
		this.contar('calculos', this.funciones);
		this.paso(this.funciones === 1 ? 'calcular.una' : 'calcular', { palabra: dato, k: this.funciones, posiciones, inicio, salto }, { activo: posiciones.map((_, i) => `f${i}`) });
		return this.actual;
	}

	/** Lo que se señala al tratar la posición de la función i. */
	marcar(i, estado = 'activo') {
		this.actual.vamos = i;
		return { [estado]: [casilla(this.actual.posiciones[i])], visitado: this.actual.posiciones.slice(0, i).map((_, j) => `f${j}`) };
	}

	senalarOrigen(palabra, posicion) {
		this.origen = palabra ? [{ palabra, posicion }] : [];
	}

	terminar() {
		this.actual = null;
		this.origen = [];
	}

	lleno() {
		if (this.palabras.length < MAXIMO) {
			return false;
		}
		this.terminar();
		this.paso('lleno', { maximo: MAXIMO });
		return true;
	}

	// ---- Consultar ------------------------------------------------------------

	consultar({ valor }) {
		const { dato, posiciones } = this.calcular(valor);
		const anadida = this.buscarAnadida(valor);
		for (let i = 0; i < posiciones.length; i++) {
			const p = posiciones[i];
			const cuanto = this.casillas[p];
			this.contar('accesos');
			const datos = { palabra: dato, p, cuanto };
			if (cuanto === 0) {
				this.negar(anadida, datos, i);
				return;
			}
			this.paso(`mirar.${this.tipo}.${i === 0 ? 'primera' : 'otra'}`, datos, this.marcar(i), { respuesta: 0 });
		}
		this.actual.vamos = null;
		this.paso('consultar.quiza', { palabra: dato, k: this.funciones }, { activo: posiciones.map(casilla) }, { respuesta: 1 });
		if (anadida) {
			this.paso('consultar.acierto', { palabra: anadida }, { encontrado: [anadida] });
			return;
		}
		this.explicarFalsoPositivo(dato, posiciones);
	}

	/** Un solo 0 basta para decir que no. Si la palabra está en la lista, ese «no» es mentira. */
	negar(anadida, datos, i) {
		if (anadida) {
			this.paso('mirar.falsoNegativo', datos, { ...this.marcar(i), error: [anadida] });
			return;
		}
		// Si ya se quitó algo que no estaba, un 0 no asegura nada: entonces no se pregunta.
		const extra = this.indebidas > 0 ? {} : { respuesta: 1 };
		this.paso(`mirar.${this.tipo}.cero`, datos, { ...this.marcar(i), descartado: [datos.palabra] }, extra);
	}

	/** Todas sus posiciones están ocupadas y nadie la añadió: hay que decir quién las ocupó. */
	explicarFalsoPositivo(dato, posiciones) {
		// Una posición ocupada sin que nadie la use: solo pasa si su contador llegó al tope.
		const atascada = posiciones.find(p => this.usan(p).length === 0);
		if (atascada !== undefined) {
			this.paso('consultar.atascado', { palabra: dato, p: atascada }, { error: [dato], activo: [casilla(atascada)] });
			return;
		}
		this.origen = posiciones.map(p => ({ palabra: this.usan(p)[0], posicion: p }));
		const otras = [...new Set(this.origen.map(o => o.palabra))];
		this.paso('consultar.falso', { palabra: dato, otras, k: this.funciones }, { error: [dato], comparando: otras });
	}

	vaciar() {
		this.casillas = Array(this.tamano).fill(0);
		this.palabras = [];
		this.terminar();
		this.paso('vaciar');
	}
}

/** Un bit por posición: se enciende y ya no se apaga nunca. */
export class FiltroBloom extends Filtro {
	get tipo() {
		return 'bit';
	}

	anadir({ valor }) {
		const repetida = this.buscarAnadida(valor);
		if (!repetida && this.lleno()) {
			return;
		}
		const { dato, posiciones } = this.calcular(valor);
		if (repetida) {
			this.paso('anadir.repetida', { palabra: repetida, k: this.funciones }, { encontrado: [repetida] });
			return;
		}
		if (posiciones.every(p => this.casillas[p] === 1)) {
			this.contar('accesos', posiciones.length);
			this.paso('anadir.sinCambios', { palabra: dato }, { activo: posiciones.map(casilla) });
		}
		else {
			posiciones.forEach((p, i) => this.poner(p, i));
		}
		this.palabras.push(dato);
		this.terminar();
		this.paso('anadir.fin', { palabra: dato, k: this.funciones }, { nuevo: [dato] });
	}

	poner(p, i) {
		this.contar('accesos');
		if (this.casillas[p] === 1) {
			const [otra] = this.usan(p);
			this.senalarOrigen(otra, p);
			this.paso('poner.compartida', { p, otra }, this.marcar(i));
			return;
		}
		this.casillas[p] = 1;
		this.senalarOrigen(null);
		this.paso('poner.nueva', { p }, this.marcar(i, 'nuevo'));
	}

	/** Muchas palabras seguidas, a un paso por palabra. */
	cargar({ palabras }) {
		const nuevas = [...new Set(palabras.split(/[ ,]+/))].filter(v => !this.buscarAnadida(v));
		if (nuevas.length === 0) {
			this.terminar();
			this.paso('cargar.nada');
			return;
		}
		for (const valor of nuevas) {
			if (this.lleno()) {
				return;
			}
			const dato = this.dato(valor);
			const posiciones = this.posicionesDe(valor);
			const estrena = posiciones.filter(p => this.casillas[p] === 0);
			estrena.forEach(p => { this.casillas[p] = 1; });
			this.actual = { dato, posiciones, vamos: null };
			this.contar('calculos', this.funciones);
			this.contar('accesos', this.funciones);
			this.paso('cargar.palabra', { palabra: dato, posiciones, nuevos: estrena.length }, { nuevo: estrena.map(casilla) });
			this.palabras.push(dato);
		}
		this.terminar();
		const unos = this.casillas.filter(Boolean).length;
		this.paso(this.falsos >= 50 ? 'cargar.saturado' : 'cargar.fin', { unos, tamano: this.tamano, falsos: this.falsos });
	}

	/** No quita nada: enseña por qué no se puede. */
	quitar({ valor }) {
		const { dato, posiciones } = this.calcular(valor);
		const cero = posiciones.findIndex(p => this.casillas[p] === 0);
		if (cero >= 0) {
			this.paso('quitar.noEsta', { palabra: dato, p: posiciones[cero] }, { ...this.marcar(cero), descartado: [dato] });
			return;
		}
		this.paso('quitar.tentacion', { palabra: dato, k: this.funciones }, { borrar: posiciones.map(casilla) });
		const comun = posiciones.map(p => ({ posicion: p, palabra: this.usan(p).find(d => d.v !== valor) })).find(o => o.palabra);
		if (comun) {
			this.origen = [comun];
			this.paso('quitar.compartida', { palabra: dato, p: comun.posicion, otra: comun.palabra, k: this.funciones }, { error: [casilla(comun.posicion)], comparando: [comun.palabra] }, { respuesta: 0 });
			return;
		}
		this.paso('quitar.sinSaber', { palabra: dato, k: this.funciones }, { activo: posiciones.map(casilla) }, { respuesta: 0 });
	}

	describir() {
		const unos = this.casillas.flatMap((c, i) => (c ? [i] : []));
		const palabras = this.palabras.map(d => d.v).join(', ') || 'ninguna';
		return unos.length === 0 ? `Filtro vacío: ${this.tamano} posiciones a 0.` : `Filtro de ${this.tamano} bits, con unos en: ${unos.join(', ')}. Palabras añadidas: ${palabras}.`;
	}
}

/** Un contador por posición: al quitar una palabra se resta, y las demás se conservan. */
export class FiltroContadores extends Filtro {
	crear({ tamano, funciones, tope = 15 } = {}) {
		super.crear({ tamano, funciones });
		this.tope = tope;
		// Veces que se ha quitado algo que nunca se añadió: desde ahí los contadores mienten.
		this.indebidas = 0;
	}

	get tipo() {
		return 'contador';
	}

	anadir({ valor }) {
		if (this.lleno()) {
			return;
		}
		const repetida = Boolean(this.buscarAnadida(valor));
		const { dato, posiciones } = this.calcular(valor);
		posiciones.forEach((p, i) => this.sumar(p, i));
		this.palabras.push(dato);
		this.terminar();
		this.paso(repetida ? 'anadir.otraVez' : 'anadir.finContadores', { palabra: dato }, { nuevo: [dato] });
	}

	sumar(p, i) {
		const antes = this.casillas[p];
		const [otra] = this.usan(p);
		this.contar('accesos');
		this.senalarOrigen(null);
		if (antes === this.tope) {
			this.paso('sumar.tope', { p, tope: this.tope }, this.marcar(i));
			return;
		}
		this.casillas[p]++;
		if (antes + 1 === this.tope) {
			this.paso('sumar.llega', { p, antes, tope: this.tope }, this.marcar(i));
			return;
		}
		if (antes > 0 && otra) {
			this.senalarOrigen(otra, p);
			this.paso('sumar.compartida', { p, otra, antes, ahora: antes + 1 }, this.marcar(i));
			return;
		}
		this.paso('sumar', { p, antes, ahora: antes + 1 }, this.marcar(i, 'nuevo'));
	}

	quitar({ valor }) {
		const { dato, posiciones } = this.calcular(valor);
		const cero = posiciones.findIndex(p => this.casillas[p] === 0);
		this.contar('accesos', cero >= 0 ? cero + 1 : posiciones.length);
		if (cero >= 0) {
			this.paso('quitar.noEsta', { palabra: dato, p: posiciones[cero] }, { ...this.marcar(cero), descartado: [dato] });
			return;
		}
		const anadida = this.buscarAnadida(valor);
		if (anadida) {
			this.paso('quitar.comprobada', { palabra: anadida, k: this.funciones }, { borrar: [anadida], activo: posiciones.map(casilla) });
			this.palabras = this.palabras.filter(d => d !== anadida);
		}
		else {
			this.indebidas++;
			this.paso('quitar.indebida', { palabra: dato, k: this.funciones }, { error: [dato], activo: posiciones.map(casilla) });
		}
		const algoBaja = posiciones.some(p => this.casillas[p] < this.tope);
		posiciones.forEach((p, i) => this.restar(p, i));
		this.acabarDeQuitar(dato.v, { bienQuitada: Boolean(anadida), algoBaja });
	}

	restar(p, i) {
		const antes = this.casillas[p];
		this.contar('accesos');
		this.senalarOrigen(null);
		if (antes === this.tope) {
			this.paso('restar.tope', { p, tope: this.tope }, this.marcar(i));
			return;
		}
		this.casillas[p]--;
		// Mejor nombrar a otra palabra que a la misma, si se añadió varias veces.
		const usan = this.usan(p);
		const otra = usan.find(d => d.v !== this.actual.dato.v) ?? usan[0];
		if (antes === 1 && otra) {
			this.senalarOrigen(otra, p);
			this.paso('restar.dano', { p, otra }, this.marcar(i, 'error'));
			return;
		}
		if (otra) {
			this.senalarOrigen(otra, p);
			const clave = otra.v === this.actual.dato.v ? 'restar.repetida' : 'restar.compartida';
			this.paso(clave, { p, otra, antes, ahora: antes - 1 }, this.marcar(i));
			return;
		}
		this.paso('restar', { p, antes, ahora: antes - 1 }, this.marcar(i));
	}

	acabarDeQuitar(palabra, { bienQuitada, algoBaja }) {
		this.terminar();
		const negadas = this.palabras.filter(d => this.posicionesDe(d.v).some(p => this.casillas[p] === 0));
		const queda = this.buscarAnadida(palabra);
		if (negadas.length > 0) {
			const distintas = negadas.filter((d, i) => negadas.findIndex(otra => otra.v === d.v) === i);
			this.paso('quitar.negadas', { negadas: distintas, n: distintas.length }, { error: negadas }, { respuesta: 1 });
		}
		else if (!algoBaja && !bienQuitada) {
			this.paso('quitar.sinEfecto', { palabra });
		}
		else if (!bienQuitada) {
			this.paso('quitar.descuadrado');
		}
		else if (queda) {
			this.paso('quitar.quedaOtra', { palabra: queda }, { encontrado: [queda] });
		}
		else if (this.palabras.length === 0) {
			this.paso('quitar.ultima', { palabra });
		}
		else {
			this.paso('quitar.fin', { palabra }, {}, { respuesta: 0 });
		}
	}

	describir() {
		const ocupadas = this.casillas.flatMap((c, i) => (c > 0 ? [`${i} (${c})`] : []));
		const palabras = this.palabras.length === 0 ? 'ninguna' : this.palabras.map(d => d.v).join(', ');
		return ocupadas.length === 0 ? `Filtro vacío: ${this.tamano} contadores a 0.` : `Contadores que no están a 0: ${ocupadas.join(', ')}. Palabras añadidas: ${palabras}.`;
	}
}

export const casilla = p => `c[${p}]`;
