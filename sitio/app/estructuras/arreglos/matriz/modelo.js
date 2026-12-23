import { Modelo } from '../../../nucleo/modelo.js';

// Los mismos valores por filas y por columnas, para poder comparar las memorias.
const INICIALES = [
	[42, 75, 28, 60],
	[53, 36, 84, 47],
	[69, 31, 58, 96],
	[77, 40, 63, 29]
];

/**
 * Matriz guardada en una sola fila de casillas. Lo que existe es «memoria»; la
 * tabla de filas y columnas es otra forma de mirarla.
 *
 * Un bloque es lo que se guarda seguido: una fila entera o una columna entera,
 * según la variante.
 */
class Matriz extends Modelo {
	crear({ filas = 3, columnas = 4 }) {
		this.filas = filas;
		this.columnas = columnas;
		this.memoria = Array(filas * columnas).fill(null);
		for (let f = 0; f < filas; f++) {
			for (let c = 0; c < columnas; c++) {
				this.memoria[this.posicion(f, c)] = this.dato(INICIALES[f][c]);
			}
		}
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// { fila, columna, paso } mientras se calcula; paso: pide, salto, suma, fuera o vuelta.
		this.calculo = null;
		// Movimientos por la memoria al recorrerla: [{ de, a }].
		this.saltos = [];
	}

	en(fila, columna) {
		return this.memoria[this.posicion(fila, columna)];
	}

	// ---- De la fila y la columna a la posición ----------------------------------

	leer({ fila, columna }) {
		if (this.calcular(fila, columna)) {
			const valor = this.en(fila, columna);
			this.contar('accesos');
			this.paso('leer', { ...this.cuentas(fila, columna), valor }, { encontrado: [valor] });
		}
		this.recoger();
	}

	escribir({ valor, fila, columna }) {
		if (this.calcular(fila, columna)) {
			const viejo = this.en(fila, columna);
			const nuevo = this.dato(valor);
			this.memoria[this.posicion(fila, columna)] = nuevo;
			this.contar('accesos');
			this.paso('escribir', { ...this.cuentas(fila, columna), valor: nuevo, viejo: { texto: viejo.v } }, { nuevo: [nuevo] });
		}
		this.recoger();
	}

	/**
	 * Cuenta cómo se llega a la posición. Devuelve false si la casilla no existe.
	 * Hasta que la cuenta termina solo se señala la tabla: dónde cae en la memoria
	 * es justo lo que falta por saber.
	 */
	calcular(fila, columna) {
		if (fila >= this.filas || columna >= this.columnas) {
			this.fuera(fila, columna);
			return false;
		}
		const cuentas = this.cuentas(fila, columna);
		const delante = this.memoria.slice(0, cuentas.salto);
		const pedida = `m[${fila},${columna}]`;
		this.calculo = { fila, columna, paso: 'pide' };
		this.paso('cuenta.pide', cuentas, { activo: [pedida] });

		this.calculo.paso = 'salto';
		this.contar('calculos');
		if (cuentas.delante === 0) {
			this.paso('cuenta.sinSalto', cuentas, { activo: [pedida] });
		}
		else {
			this.paso('cuenta.salto', cuentas, { activo: [pedida], descartado: delante }, { respuesta: this.opcionesDeSalto(cuentas) });
		}

		this.calculo.paso = 'suma';
		this.contar('calculos');
		this.paso(cuentas.dentro === 0 ? 'cuenta.sinSuma' : 'cuenta.suma', cuentas,
			{ activo: [this.en(fila, columna), 'posicion'], descartado: this.memoria.slice(0, cuentas.posicion) });
		return true;
	}

	cuentas(fila, columna) {
		const [delante, dentro] = this.repartir(fila, columna);
		const salto = delante * this.largo;
		const bloques = delante === 1 ? `${this.nombres.bloque} entera` : `${this.nombres.bloque}s enteras`;
		return { fila, columna, ...this.nombres, bloques, delante, dentro, largo: this.largo, salto, posicion: salto + dentro };
	}

	/** La buena entre los despistes típicos: la otra medida, contar desde 1 y no multiplicar. */
	opcionesDeSalto({ delante, salto }) {
		const otraMedida = this.memoria.length / this.largo;
		const posibles = [...new Set([salto, delante * otraMedida, salto + this.largo, delante])].slice(0, 3).sort((a, b) => a - b);
		return { correcta: posibles.indexOf(salto), opciones: posibles.map(String) };
	}

	/** La casilla pedida no existe, aunque la cuenta dé un número. */
	fuera(fila, columna) {
		const esFila = fila >= this.filas;
		const cuentas = this.cuentas(fila, columna);
		this.calculo = { fila, columna, paso: 'fuera' };
		this.paso('fuera.noExiste', { cual: esFila ? 'fila' : 'columna', pedida: esFila ? fila : columna, ultima: (esFila ? this.filas : this.columnas) - 1 }, { error: ['fuera'] });
		this.calculo.paso = 'suma';
		const otra = this.memoria[cuentas.posicion];
		if (otra) {
			const [suFila, suColumna] = this.casillaDe(cuentas.posicion);
			this.paso('fuera.deOtra', { ...cuentas, otra, suFila, suColumna }, { error: [otra, 'posicion'] });
		}
		else {
			this.paso('fuera.memoria', { ...cuentas, ultima: this.memoria.length - 1 }, { error: ['ajena', 'posicion'] });
		}
	}

	// ---- De la posición a la fila y la columna ----------------------------------

	localizar({ posicion }) {
		const valor = this.memoria[posicion];
		const delante = Math.floor(posicion / this.largo);
		const dentro = posicion % this.largo;
		const datos = { ...this.nombres, posicion, largo: this.largo, delante, dentro, valor };
		this.calculo = { posicion, delante: null, dentro: null, paso: 'vuelta' };
		this.paso('vuelta.pide', datos, { activo: [`a[${posicion}]`] });

		this.calculo.delante = delante;
		this.contar('calculos');
		this.paso('vuelta.bloque', datos, { activo: this.bloque(delante) });

		this.calculo.dentro = dentro;
		this.contar('calculos');
		this.paso('vuelta.dentro', datos, { encontrado: [valor] });
		this.recoger();
	}

	/** La fila y la columna de una posición: repartir() también sirve de vuelta. */
	casillaDe(posicion) {
		return this.repartir(Math.floor(posicion / this.largo), posicion % this.largo);
	}

	bloque(i) {
		return this.memoria.slice(i * this.largo, (i + 1) * this.largo);
	}

	// ---- Recorrerla entera ------------------------------------------------------

	/** La primera línea se cuenta casilla a casilla; las demás, de una vez. */
	recorrer({ orden }) {
		const lineas = this.lineas(orden);
		const linea = orden === 'filas' ? 'fila' : 'columna';
		const seguido = orden === this.orden;
		const vistos = [];
		lineas[0].forEach((posicion, i) => {
			const valor = this.memoria[posicion];
			const anterior = lineas[0][i - 1];
			this.saltos = i === 0 ? [] : [{ de: anterior, a: posicion }];
			this.contarSaltos();
			this.contar('accesos');
			const clave = i === 0 ? 'recorrer.empieza' : seguido ? 'recorrer.vecina' : 'recorrer.salta';
			this.paso(clave, { valor, linea, posicion, lejos: posicion - anterior }, { activo: [valor], visitado: vistos }, i === 1 ? { respuesta: seguido ? 0 : 1 } : {});
			vistos.push(valor);
		});
		for (let k = 1; k < lineas.length; k++) {
			this.recorrerLinea(lineas, k, { linea, seguido, vistos });
		}
		this.saltos = [];
		this.paso(seguido ? 'recorrer.finSeguido' : 'recorrer.finSaltos', { linea, cuantas: this.memoria.length, saltos: this.cuenta.saltos || 0 }, { visitado: vistos });
	}

	recorrerLinea(lineas, k, { linea, seguido, vistos }) {
		const posiciones = lineas[k];
		const valores = posiciones.map(p => this.memoria[p]);
		const antes = lineas[k - 1].at(-1);
		this.saltos = posiciones.map((a, i) => ({ de: i === 0 ? antes : posiciones[i - 1], a }));
		this.contarSaltos();
		this.contar('accesos', posiciones.length);
		this.paso(seguido ? 'recorrer.lineaSeguida' : 'recorrer.lineaSaltos', { linea, numero: k, antes, primera: posiciones[0], ultima: posiciones.at(-1), posiciones },
			{ activo: valores, visitado: vistos });
		vistos.push(...valores);
	}

	/** Las posiciones de la memoria, en el orden en que se visitan. */
	lineas(orden) {
		const [cuantas, largo] = orden === 'filas' ? [this.filas, this.columnas] : [this.columnas, this.filas];
		return Array.from({ length: cuantas }, (_, k) => Array.from({ length: largo }, (__, i) => (orden === 'filas' ? this.posicion(k, i) : this.posicion(i, k))));
	}

	/** Pasar a la casilla de al lado no es un salto. */
	contarSaltos() {
		const lejos = this.saltos.filter(({ de, a }) => a !== de + 1).length;
		if (lejos > 0) {
			this.contar('saltos', lejos);
		}
	}

	// ---- Trasponer --------------------------------------------------------------

	/** Cambia filas por columnas sin otra matriz: cada casilla con su reflejo. */
	trasponer() {
		const { filas, columnas } = this;
		if (filas !== columnas) {
			this.paso('trasponer.noCuadrada', { filas, columnas });
			return;
		}
		const diagonal = Array.from({ length: filas }, (_, i) => this.en(i, i));
		this.paso('trasponer.diagonal', {}, { encontrado: diagonal });
		for (let f = 0; f < filas; f++) {
			for (let c = f + 1; c < columnas; c++) {
				this.cambiar(this.posicion(f, c), this.posicion(c, f));
				this.contar('intercambios');
				this.paso('trasponer.cambia', { baja: this.en(c, f), sube: this.en(f, c), f, c }, { activo: [this.en(c, f), this.en(f, c)] });
			}
		}
		this.paso('trasponer.fin', { parejas: this.cuenta.intercambios }, { encontrado: diagonal }, { respuesta: 0 });
	}

	cambiar(i, j) {
		[this.memoria[i], this.memoria[j]] = [this.memoria[j], this.memoria[i]];
	}

	describir() {
		const filas = Array.from({ length: this.filas }, (_, f) => Array.from({ length: this.columnas }, (__, c) => this.en(f, c).v).join(', '));
		return `Matriz de ${this.filas} filas y ${this.columnas} columnas: ${filas.join('; ')}. En memoria: ${this.memoria.map(d => d.v).join(', ')}.`;
	}
}

export class MatrizPorFilas extends Matriz {
	get orden() { return 'filas'; }
	get largo() { return this.columnas; }
	get nombres() { return { bloque: 'fila', otra: 'columna' }; }
	repartir(fila, columna) { return [fila, columna]; }
	posicion(fila, columna) { return fila * this.columnas + columna; }
}

export class MatrizPorColumnas extends Matriz {
	get orden() { return 'columnas'; }
	get largo() { return this.filas; }
	get nombres() { return { bloque: 'columna', otra: 'fila' }; }
	repartir(fila, columna) { return [columna, fila]; }
	posicion(fila, columna) { return columna * this.filas + fila; }
}
