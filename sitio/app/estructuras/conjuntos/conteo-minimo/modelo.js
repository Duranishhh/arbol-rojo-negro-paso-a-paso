import { Modelo } from '../../../nucleo/modelo.js';

/** Lo que admite el dibujo: palabras distintas y llegadas en total. */
export const MAX_PALABRAS = 8;
export const MAX_LLEGADAS = 99;

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
/** Cada fila hace la misma cuenta con las letras, pero multiplica por un número distinto. */
const BASES = [31, 17, 7, 43];

const cuentaCon = (palabra, base) => [...palabra].reduce((total, letra) => (total * base + ALFABETO.indexOf(letra) + 1) % 1009, 0);
const suma = numeros => numeros.reduce((s, n) => s + n, 0);

export const casilla = (f, c) => `t[${f},${c}]`;

/**
 * Lo común a las dos variantes. En llegadas se apunta lo que ha pasado de
 * verdad, solo para poder comparar: la tabla no usa esa lista para nada.
 */
class Conteo extends Modelo {
	crear({ columnas = 8, filas = 3 } = {}) {
		this.tabla = Array.from({ length: filas }, () => Array(columnas).fill(0));
		// Lo que ha pasado de verdad: [{ id, v, veces }].
		this.llegadas = [];
		this.recoger();
	}

	/** Quita lo que dejó a la vista la operación anterior. */
	recoger() {
		// La palabra que se está tratando: { dato, columnas, fila, desglose }.
		this.actual = null;
		// Palabras cuya respuesta ya se ha visto y se puede comparar con la verdad.
		this.preguntadas = [];
		this.conClasico = false;
		this.otra = null;
	}

	get filas() {
		return this.tabla.length;
	}

	get columnas() {
		return this.tabla[0].length;
	}

	get total() {
		return suma(this.llegadas.map(d => d.veces));
	}

	// ---- Cuentas ----------------------------------------------------------------

	/** La casilla que le toca a una palabra en cada fila. */
	columnasDe(palabra) {
		return BASES.slice(0, this.filas).map(base => cuentaCon(palabra, base) % this.columnas);
	}

	contadoresDe(palabra) {
		return this.columnasDe(palabra).map((c, f) => this.tabla[f][c]);
	}

	/** Lo que responde la tabla: el menor de sus contadores. */
	estimacion(palabra) {
		return Math.min(...this.contadoresDe(palabra));
	}

	vecesDe(palabra) {
		return this.buscarLlegada(palabra)?.veces ?? 0;
	}

	buscarLlegada(palabra) {
		return this.llegadas.find(d => d.v === palabra);
	}

	/** Las palabras que han sumado en una casilla. */
	pasanPor(f, c) {
		return this.llegadas.filter(d => this.columnasDe(d.v)[f] === c);
	}

	/** Lo que marcaría una casilla si cada llegada sumara siempre en todas sus filas. */
	contadorClasico(f, c) {
		return suma(this.pasanPor(f, c).map(d => d.veces));
	}

	estimacionClasica(palabra) {
		return Math.min(...this.columnasDe(palabra).map((c, f) => this.contadorClasico(f, c)));
	}

	// ---- Llegadas ---------------------------------------------------------------

	/** Apunta en la lista de verdad. Devuelve false si el dibujo no admite más. */
	apuntar(dato, veces) {
		const conocida = this.buscarLlegada(dato.v);
		if (!conocida && this.llegadas.length === MAX_PALABRAS) {
			this.actual = null;
			this.paso('lleno.palabras', { maximo: MAX_PALABRAS });
			return false;
		}
		if (this.total + veces > MAX_LLEGADAS) {
			this.actual = null;
			this.paso('lleno.llegadas', { maximo: MAX_LLEGADAS });
			return false;
		}
		if (conocida) {
			conocida.veces += veces;
		}
		else {
			this.llegadas.push({ ...this.copia(dato), veces });
		}
		return true;
	}

	anadir({ valor }) {
		this.recoger();
		const dato = this.dato(valor);
		if (!this.apuntar(dato, 1)) {
			return;
		}
		const columnas = this.atender(dato);
		this.paso(this.filas === 1 ? 'llega.una' : 'llega', { palabra: dato, columnas }, { activo: [dato] });
		this.sumarLlegada(dato, columnas);
	}

	/** La palabra pasa por las funciones hash y cada fila le da su casilla. */
	atender(dato) {
		const columnas = this.columnasDe(dato.v);
		this.actual = { dato, columnas, fila: null, desglose: false };
		this.contar('calculos', this.filas);
		return columnas;
	}

	/** Muchas llegadas seguidas, a un paso por palabra. */
	cargar({ palabras }) {
		this.recoger();
		for (const { v, veces } of leerFlujo(palabras)) {
			const dato = this.dato(v);
			if (!this.apuntar(dato, veces)) {
				return;
			}
			this.atender(dato);
			const cambian = this.sumar(v, veces);
			this.paso('cargar.palabra', { palabra: dato, veces, filas: this.filas, valores: this.contadoresDe(v) }, { activo: cambian });
		}
		this.actual = null;
		this.paso('cargar.fin', { total: this.total, distintas: this.llegadas.length, contadores: this.filas * this.columnas });
	}

	// ---- Preguntar --------------------------------------------------------------

	estimar({ valor }) {
		this.recoger();
		const dato = this.dato(valor);
		const columnas = this.atender(dato);
		this.paso(this.filas === 1 ? 'preguntar.una' : 'preguntar', { palabra: dato, columnas }, { activo: [dato] });
		this.elegirMenor(dato, columnas);
		this.compararConVerdad(dato, columnas);
	}

	elegirMenor(dato, columnas) {
		const valores = this.contadoresDe(dato.v);
		const menor = Math.min(...valores);
		const mayor = Math.max(...valores);
		const todas = columnas.map((c, f) => casilla(f, c));
		this.contar('accesos', this.filas);
		if (menor === mayor) {
			this.paso(this.filas === 1 ? 'leer.una' : 'leer.iguales', { palabra: dato, menor, cuantos: this.filas }, { encontrado: todas });
			return;
		}
		this.paso('leer', { palabra: dato, valores }, { comparando: todas });
		const datos = { palabra: dato, valores, menor, mayor, media: suma(valores) / valores.length };
		const marcas = { encontrado: todas.filter((_, f) => valores[f] === menor), descartado: todas.filter((_, f) => valores[f] !== menor) };
		this.paso(menor === 0 ? 'menor.cero' : 'menor', datos, marcas, { respuesta: 1 });
	}

	/** La respuesta ya está dada; ahora se mira en la lista si era verdad. */
	compararConVerdad(dato, columnas) {
		const dice = this.estimacion(dato.v);
		const anotada = this.buscarLlegada(dato.v);
		const real = this.vecesDe(dato.v);
		const clasico = this.estimacionClasica(dato.v);
		const otras = this.llegadas.filter(d => d !== anotada && this.columnasDe(d.v).some((c, f) => c === columnas[f]));
		this.actual.desglose = true;
		this.preguntadas = [dato.v];
		const datos = { palabra: anotada || dato, dice, real, clasico, otras, filas: this.filas };
		const menores = columnas.map((c, f) => casilla(f, c)).filter((_, f) => this.contadoresDe(dato.v)[f] === dice);
		if (dice === real) {
			const clave = real === 0 ? 'verdad.cero' : clasico > dice ? 'verdad.mejor' : 'verdad.exacta';
			this.paso(this.segunFilas(clave), datos, { encontrado: [...menores, ...(anotada ? [anotada] : [])] });
			return;
		}
		const clave = real === 0 ? 'verdad.fantasma' : clasico > dice ? 'verdad.menosExceso' : 'verdad.exceso';
		this.paso(this.segunFilas(clave), datos, { encontrado: menores, comparando: otras });
	}

	/** Con una sola fila no hay otra con la que comparar, y se explica de otro modo. */
	segunFilas(clave) {
		return this.filas === 1 && ['verdad.exacta', 'verdad.exceso'].includes(clave) ? `${clave}.una` : clave;
	}

	/** Todas las palabras a la vez, para ver el error de la tabla entera. */
	comparar() {
		this.recoger();
		if (this.llegadas.length === 0) {
			this.paso('comparar.vacia');
			return;
		}
		this.preguntadas = this.llegadas.map(d => d.v);
		this.contar('accesos', this.filas * this.llegadas.length);
		const excesos = this.llegadas.map(d => this.estimacion(d.v) - d.veces);
		const mayor = Math.max(...excesos);
		const exactas = excesos.filter(e => e === 0).length;
		if (mayor === 0) {
			this.paso('comparar.exactas', { cuantas: this.llegadas.length });
		}
		else {
			this.paso('comparar.exceso', { exactas, pasadas: excesos.length - exactas });
			const peor = this.llegadas[excesos.indexOf(mayor)];
			this.paso('comparar.peor', { palabra: peor, real: peor.veces, exceso: mayor }, { comparando: [peor] });
			this.mirarLaMasFrecuente(peor);
		}
		this.compararConClasico(suma(excesos));
	}

	/** Un mismo exceso, que en una palabra rara es un disparate, en una frecuente ni se nota. */
	mirarLaMasFrecuente(peor) {
		const primera = this.llegadas.reduce((a, b) => (b.veces > a.veces ? b : a));
		const dice = this.estimacion(primera.v);
		const esLaUnica = this.llegadas.filter(d => d.veces === primera.veces).length === 1;
		const sePasaPoco = dice > primera.veces && dice <= primera.veces * 1.15;
		if (primera !== peor && primera.veces >= 10 && esLaUnica && sePasaPoco) {
			this.paso('comparar.frecuente', { palabra: primera, real: primera.veces, dice }, { encontrado: [primera] });
		}
	}

	compararConClasico() {}

	vaciar() {
		this.crear({ columnas: this.columnas, filas: this.filas });
		this.paso('vaciar');
	}

	describir() {
		if (this.total === 0) {
			return `Tabla a 0, con ${this.filas} ${this.filas === 1 ? 'fila' : 'filas'} de ${this.columnas} contadores.`;
		}
		const filas = this.tabla.map((fila, f) => `Fila ${f + 1}: ${fila.join(' ')}.`).join(' ');
		return `${filas} Lo que ha pasado de verdad: ${this.llegadas.map(d => `${d.v} ${d.veces}`).join(', ')}.`;
	}
}

/** Cada llegada suma en todas sus filas, haya lo que haya. */
export class ConteoClasico extends Conteo {
	/** Cada contador es la suma de todo lo que ha pasado por él. */
	get sumaSiempre() {
		return true;
	}

	/** Suma de golpe, sin contarlo. Devuelve las casillas que cambian. */
	sumar(palabra, veces) {
		this.contar('accesos', this.filas);
		return this.columnasDe(palabra).map((c, f) => {
			this.tabla[f][c] += veces;
			return casilla(f, c);
		});
	}

	sumarLlegada(dato, columnas) {
		columnas.forEach((c, f) => {
			const antes = this.tabla[f][c];
			const otras = this.pasanPor(f, c).filter(d => d.v !== dato.v);
			this.tabla[f][c]++;
			this.actual.fila = f;
			this.contar('accesos');
			this.paso(otras.length > 0 ? 'sumar.compartida' : 'sumar', { fila: f + 1, c, antes, ahora: antes + 1, otras, cuantas: otras.length }, { activo: [casilla(f, c)] });
		});
		this.actual.fila = null;
		this.paso('anadir.fin', { palabra: dato, filas: this.filas, contadores: this.filas * this.columnas }, { nuevo: [this.buscarLlegada(dato.v)] });
	}

	/** Suma a esta tabla la de otro ordenador que ha contado por su lado. */
	juntar({ palabras }) {
		this.recoger();
		const flujo = leerFlujo(palabras);
		const distintas = new Set([...this.llegadas, ...flujo].map(d => d.v)).size;
		if (distintas > MAX_PALABRAS) {
			this.paso('juntar.noCaben', { distintas, maximo: MAX_PALABRAS });
			return;
		}
		if (this.total + suma(flujo.map(d => d.veces)) > MAX_LLEGADAS) {
			this.paso('lleno.llegadas', { maximo: MAX_LLEGADAS });
			return;
		}
		this.otra = this.tabla.map((fila, f) => fila.map((_, c) => suma(flujo.filter(d => this.columnasDe(d.v)[f] === c).map(d => d.veces))));
		this.paso('juntar.otra', { flujo: flujo.map(d => `${d.v} ${d.veces}`) });

		flujo.forEach(({ v, veces }) => this.apuntar(this.dato(v), veces));
		const cambian = [];
		this.otra.forEach((fila, f) => fila.forEach((veces, c) => {
			this.tabla[f][c] += veces;
			if (veces > 0) {
				cambian.push(casilla(f, c));
			}
		}));
		this.contar('accesos', this.filas * this.columnas);
		this.paso('juntar.suma', {}, { activo: cambian }, { respuesta: 0 });
		this.otra = null;
		this.paso('juntar.fin', { total: this.total });
	}
}

/** Cada llegada sube solo los contadores que se quedarían cortos. */
export class ConteoConservador extends Conteo {
	get sumaSiempre() {
		return false;
	}

	sumar(palabra, veces) {
		const meta = this.estimacion(palabra) + veces;
		this.contar('accesos', this.filas);
		return this.columnasDe(palabra).flatMap((c, f) => {
			if (this.tabla[f][c] >= meta) {
				return [];
			}
			this.tabla[f][c] = meta;
			return [casilla(f, c)];
		});
	}

	sumarLlegada(dato, columnas) {
		const valores = this.contadoresDe(dato.v);
		const menor = Math.min(...valores);
		const meta = menor + 1;
		const todas = columnas.map((c, f) => casilla(f, c));
		this.contar('accesos', this.filas);
		this.paso('conservador.leer', { palabra: dato, valores, menor, meta }, { comparando: todas });
		if (valores.every(v => v === menor)) {
			columnas.forEach((c, f) => { this.tabla[f][c] = meta; });
			this.paso('conservador.todas', { cuantos: this.filas, menor, meta }, { activo: todas });
		}
		else {
			columnas.forEach((c, f) => this.subirSiHaceFalta(f, c, dato, meta));
		}
		this.actual.fila = null;
		const quietos = valores.filter(v => v >= meta).length;
		this.paso(quietos > 0 ? 'conservador.fin' : 'anadir.fin', { palabra: dato, meta, quietos, filas: this.filas, contadores: this.filas * this.columnas }, { nuevo: [this.buscarLlegada(dato.v)] });
	}

	subirSiHaceFalta(f, c, dato, meta) {
		const antes = this.tabla[f][c];
		const sube = antes < meta;
		this.tabla[f][c] = Math.max(antes, meta);
		this.actual.fila = f;
		this.paso(sube ? 'conservador.sube' : 'conservador.deja', { fila: f + 1, palabra: dato, antes, meta }, { [sube ? 'activo' : 'descartado']: [casilla(f, c)] }, { respuesta: sube ? 0 : 1 });
	}

	compararConClasico(exceso) {
		const clasico = suma(this.llegadas.map(d => this.estimacionClasica(d.v) - d.veces));
		this.conClasico = true;
		this.paso(clasico > exceso ? 'comparar.clasico' : 'comparar.igualQueClasico', { exceso, clasico });
	}
}

/** 'gato 5 perro luna 2' son cinco veces gato, una perro y dos luna. Se conserva el orden. */
export function leerFlujo(escrito) {
	const flujo = [];
	for (const trozo of escrito.split(/[ ,]+/).filter(Boolean)) {
		if (/^\d+$/.test(trozo)) {
			flujo.at(-1).veces = Number(trozo);
		}
		else {
			flujo.push({ v: trozo, veces: 1 });
		}
	}
	return flujo;
}
