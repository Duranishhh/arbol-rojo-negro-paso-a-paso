import { Modelo } from '../../../nucleo/modelo.js';

/** Primo mayor que cualquier clave: así dos claves distintas nunca dan el mismo resto. */
export const PRIMO = 101;
export const MAXIMO = 10;
/** El reparto vale si el segundo nivel ocupa menos de estas casillas por clave. */
const CASILLAS_POR_CLAVE = 4;

/**
 * Hash perfecto de dos niveles (Fredman, Komlós y Szemerédi).
 *
 * La función de reparto manda cada clave a una cubeta. Cada cubeta con k claves
 * tiene su propia tabla, de k × k casillas, y su propia función, elegida para
 * que dentro no choquen.
 */
export class HashPerfecto extends Modelo {
	crear({ multiplicar = 3, sumar = 42 } = {}) {
		this.primera = { a: multiplicar, b: sumar };
		this.vaciarTabla();
	}

	vaciarTabla() {
		this.reparto = null;
		// Cada cubeta: las claves aún sin casilla, su función y su tabla (nula hasta que se reserva).
		this.cubetas = [];
		// Claves que aún no tienen cubeta. Al salir dejan su hueco, para que las demás no se muevan.
		this.espera = [];
		this.medido = false;
		this.calculo = null;
		this.choque = null;
	}

	// ---- Las funciones --------------------------------------------------------

	sortearFuncion(anterior) {
		let nueva;
		do {
			nueva = { a: 1 + this.azar(PRIMO - 1), b: this.azar(PRIMO) };
		} while (anterior && nueva.a === anterior.a && nueva.b === anterior.b);
		this.contar('funciones');
		return nueva;
	}

	/** Hace la cuenta de una clave y la deja a la vista. */
	calcular(dato, funcion, casillas) {
		const cuenta = aplicar(funcion, dato.v, casillas);
		this.calculo = { dato: this.copia(dato), ...funcion, ...cuenta, casillas };
		this.contar('calculos');
		return cuenta;
	}

	// ---- Construir ------------------------------------------------------------

	construir({ claves }) {
		this.empezar(claves);
		this.repartir();
		this.ajustarEspacio();
		this.reservar();
		this.colocarSolas();
		this.cubetas.forEach((cubeta, j) => {
			if (cubeta.claves.length > 0) {
				this.llenar(cubeta, j);
			}
		});
		this.calculo = null;
		this.paso('construir.fin');
	}

	empezar(claves) {
		const habia = this.cubetas.length > 0;
		const distintas = [...new Set(claves)];
		const n = distintas.length;
		const nuevas = distintas.map(v => this.dato(v));
		if (n < claves.length) {
			// La tabla anterior, si la hay, sigue en pie hasta el paso que dice que se tira.
			this.espera = nuevas;
			this.paso('construir.repetidas', { escritas: claves.length, n });
		}
		this.vaciarTabla();
		this.espera = nuevas;
		this.cubetas = distintas.map(() => ({ claves: [], funcion: null, casillas: null }));
		this.paso(habia ? 'construir.deNuevo' : 'construir.claves', { n });
	}

	repartir() {
		const m = this.cubetas.length;
		this.reparto = this.primera;
		this.contar('funciones');
		this.paso('reparto.funcion', { ...this.reparto, primo: PRIMO, m });
		this.espera.forEach((dato, i) => {
			const { producto, r, resto: j } = this.calcular(dato, this.reparto, m);
			const otras = this.cubetas[j].claves.length;
			this.espera[i] = null;
			this.cubetas[j].claves.push(dato);
			const texto = i === 0 ? 'reparto.primera' : otras > 0 ? 'reparto.colision' : 'reparto.sola';
			this.paso(texto, { clave: dato, ...this.reparto, producto, primo: PRIMO, r, m, j, otras }, { activo: [dato, `t[${j}]`] });
		});
		this.espera = [];
		this.calculo = null;
	}

	/** Mide lo que ocuparía el segundo nivel y repite el reparto hasta que quepa en el límite. */
	ajustarEspacio() {
		this.medido = true;
		const k = Math.max(...this.cubetas.map(c => cuantas(c)));
		const j = this.cubetas.findIndex(c => cuantas(c) === k);
		const pregunta = k > 2 ? { respuesta: { correcta: 2, opciones: [k, 2 * k, k * k].map(String) } } : {};
		this.paso('espacio.cuadrado', { j, k, cuadrado: k * k }, { activo: [`t[${j}]`] }, pregunta);
		while (!this.cabe()) {
			this.paso('espacio.excede', this.medidas(), {}, { respuesta: 1 });
			this.repartirDeNuevo();
		}
		this.paso('espacio.vale', this.medidas(), {}, { respuesta: 0 });
	}

	repartirDeNuevo() {
		const claves = this.cubetas.flatMap(c => c.claves);
		this.reparto = this.sortearFuncion(this.reparto);
		this.cubetas.forEach(c => { c.claves = []; });
		for (const dato of claves) {
			this.contar('calculos');
			this.cubetas[aplicar(this.reparto, dato.v, this.cubetas.length).resto].claves.push(dato);
		}
		this.paso('reparto.otra', { ...this.reparto });
	}

	reservar() {
		for (const cubeta of this.cubetas) {
			cubeta.casillas = Array(cubeta.claves.length ** 2).fill(null);
		}
		this.contar('reservas', this.cubetas.filter(c => c.casillas.length > 0).length);
		this.paso('reservar');
	}

	/** Con una sola clave y una sola casilla no hay nada que calcular. */
	colocarSolas() {
		const solas = this.cubetas.map((_, j) => j).filter(j => this.cubetas[j].claves.length === 1);
		if (solas.length === 0) {
			return;
		}
		for (const j of solas) {
			this.cubetas[j].casillas[0] = this.cubetas[j].claves.pop();
		}
		this.paso('segundo.solas', { cuantas: solas.length, cubetas: solas }, { nuevo: solas.map(j => this.cubetas[j].casillas[0]) });
	}

	/** Prueba funciones hasta dar con una que no haga chocar a las claves de la cubeta. */
	llenar(cubeta, j) {
		const claves = [...cubeta.claves];
		const casillas = cubeta.casillas.length;
		cubeta.funcion = this.sortearFuncion();
		this.calculo = null;
		this.paso('segundo.funcion', { j, ...cubeta.funcion, primo: PRIMO, casillas }, { activo: [`f${j}`] });
		while (!this.probar(cubeta, j, claves)) {
			this.choque = null;
			this.calculo = null;
			cubeta.claves = [...claves];
			cubeta.casillas.fill(null);
			cubeta.funcion = this.sortearFuncion(cubeta.funcion);
			this.paso('segundo.otra', { j, ...cubeta.funcion }, { activo: [`f${j}`] }, { respuesta: 1 });
		}
	}

	/** Coloca las claves una a una. Devuelve falso en cuanto dos piden la misma casilla. */
	probar(cubeta, j, claves) {
		const k = claves.length;
		const casillas = cubeta.casillas.length;
		for (const [i, clave] of claves.entries()) {
			const { r, resto: s } = this.calcular(clave, cubeta.funcion, casillas);
			const datos = { clave, r, s, j, k, casillas };
			const otra = cubeta.casillas[s];
			if (otra) {
				this.choque = { clave, otra };
				this.contar('choques');
				this.paso('segundo.choca', { ...datos, otra, parejas: k * (k - 1) / 2 }, { error: [clave, otra] }, { respuesta: 1 });
				return false;
			}
			cubeta.claves = cubeta.claves.filter(c => c !== clave);
			cubeta.casillas[s] = clave;
			this.paso(i === k - 1 ? 'segundo.completa' : 'segundo.coloca', datos, { nuevo: [clave] }, i > 0 ? { respuesta: 0 } : {});
		}
		return true;
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		if (this.cubetas.length === 0) {
			this.paso('buscar.sinTabla', { clave });
			return;
		}
		const buscada = this.dato(clave);
		const m = this.cubetas.length;
		const { r, resto: j } = this.calcular(buscada, this.reparto, m);
		this.contar('accesos');
		this.paso('buscar.cubeta', { clave: this.calculo.dato, r, m, j }, { activo: [`t[${j}]`] });
		if (this.cubetas[j].casillas.length === 0) {
			this.paso('buscar.vacia', { clave: this.calculo.dato, j }, { descartado: [`t[${j}]`] }, { respuesta: 0 });
		}
		else {
			this.mirarCasilla(buscada, j, this.elegirCasilla(buscada, j));
		}
		this.calculo = null;
	}

	/** Segundo salto: la función de la cubeta dice cuál es la única casilla posible. */
	elegirCasilla(buscada, j) {
		const { funcion, casillas } = this.cubetas[j];
		this.contar('accesos');
		if (!funcion) {
			this.paso('buscar.unica', { j }, { activo: [`s${j}[0]`] });
			return 0;
		}
		const { r, resto: s } = this.calcular(buscada, funcion, casillas.length);
		this.paso('buscar.casilla', { clave: this.calculo.dato, ...funcion, r, casillas: casillas.length, j, s }, { activo: [`s${j}[${s}]`] });
		return s;
	}

	mirarCasilla(buscada, j, s) {
		const hay = this.cubetas[j].casillas[s];
		const datos = { clave: this.calculo.dato, hay, s };
		if (!hay) {
			this.paso('buscar.hueco', datos, { descartado: [`s${j}[${s}]`] }, { respuesta: 0 });
			return;
		}
		this.contar('comparaciones');
		if (hay.v === buscada.v) {
			this.paso('buscar.si', { clave: hay }, { encontrado: [hay] });
			return;
		}
		this.paso('buscar.otra', datos, { descartado: [hay] }, { respuesta: 0 });
	}

	// ---- Consultas ------------------------------------------------------------

	claves() {
		return this.cubetas.flatMap(c => [...c.claves, ...(c.casillas || []).filter(Boolean)]).map(d => d.v);
	}

	/** Casillas que ocupa, u ocuparía, el segundo nivel. */
	total() {
		return this.cubetas.reduce((suma, c) => suma + cuantas(c) ** 2, 0);
	}

	limite() {
		return CASILLAS_POR_CLAVE * this.cubetas.length;
	}

	cabe() {
		return this.total() < this.limite();
	}

	medidas() {
		const n = this.cubetas.length;
		return { total: this.total(), limite: this.limite(), n, juntas: n * n };
	}

	describir() {
		if (this.cubetas.length === 0) {
			return 'Todavía no hay tabla.';
		}
		const llenas = this.cubetas.map((c, j) => ({ j, claves: [...c.claves, ...(c.casillas || []).filter(Boolean)] })).filter(c => c.claves.length > 0);
		return `Número de cubetas: ${this.cubetas.length}. Espacio del segundo nivel: ${this.total()}. ${llenas.map(({ j, claves }) => `Cubeta ${j}: ${claves.map(d => d.v).join(', ')}.`).join(' ')}`;
	}
}

/** Multiplicar, sumar, resto entre el primo y resto entre las casillas que hay. */
export function aplicar({ a, b }, clave, casillas) {
	const producto = a * clave + b;
	const r = producto % PRIMO;
	return { producto, r, resto: r % casillas };
}

/** Claves de una cubeta, tengan ya casilla o no. */
export const cuantas = cubeta => cubeta.claves.length + (cubeta.casillas || []).filter(Boolean).length;
