import { Modelo } from '../../../nucleo/modelo.js';

const INICIALES = [42, 75, 28, 60, 91, 53, 36, 84, 47, 22, 69, 31, 58, 96, 25];

/**
 * Triangular inferior: por encima de la diagonal todo son ceros. Como ya se
 * sabe, no se guardan. La fila 0 ocupa una casilla; la 1, dos; la 2, tres...
 */
export class MatrizTriangular extends Modelo {
	crear({ tamano = 4 }) {
		this.tamano = tamano;
		this.memoria = INICIALES.slice(0, tamano * (tamano + 1) / 2).map(v => this.dato(v));
		// { fila, columna, paso } mientras se calcula; paso: pide, salto, suma o cero.
		this.calculo = null;
	}

	get filas() { return this.tamano; }
	get columnas() { return this.tamano; }

	/** Casillas que ocupan todas las filas que van delante de una. */
	delanteDe(fila) {
		return fila * (fila + 1) / 2;
	}

	/** La posición en la memoria, o nulo si es uno de los ceros que no se guardan. */
	posicion(fila, columna) {
		return columna <= fila ? this.delanteDe(fila) + columna : null;
	}

	en(fila, columna) {
		return this.memoria[this.posicion(fila, columna)] || null;
	}

	leer({ fila, columna }) {
		if (!this.guardada(fila, columna)) {
			this.paso('triangular.cero', { fila, columna }, { encontrado: [`m[${fila},${columna}]`] });
		}
		else {
			const posicion = this.calcular(fila, columna);
			const valor = this.memoria[posicion];
			this.contar('accesos');
			this.paso('leer', { posicion, valor, fila, columna }, { encontrado: [valor] });
		}
		this.calculo = null;
	}

	escribir({ valor, fila, columna }) {
		if (!this.guardada(fila, columna)) {
			this.paso('triangular.sinSitio', { valor, fila, columna }, { error: [`m[${fila},${columna}]`] });
		}
		else {
			const posicion = this.calcular(fila, columna);
			const viejo = this.memoria[posicion];
			const nuevo = this.dato(valor);
			this.memoria[posicion] = nuevo;
			this.contar('accesos');
			this.paso('escribir', { posicion, valor: nuevo, viejo: { texto: viejo.v }, fila, columna }, { nuevo: [nuevo] });
		}
		this.calculo = null;
	}

	guardada(fila, columna) {
		this.calculo = { fila, columna, paso: columna <= fila ? 'pide' : 'cero' };
		this.paso('triangular.pide', { fila, columna }, { activo: [`m[${fila},${columna}]`] });
		this.contar('comparaciones');
		return columna <= fila;
	}

	calcular(fila, columna) {
		// En la memoria no se señala nada hasta saber la posición.
		const pedida = `m[${fila},${columna}]`;
		const valor = this.en(fila, columna);
		this.paso('triangular.guardada', { fila, columna, valor }, { activo: [pedida] });
		const salto = this.delanteDe(fila);
		this.calculo.paso = 'salto';
		this.contar('calculos');
		if (fila === 0) {
			this.paso('cuenta.sinSalto', { bloque: 'fila' }, { activo: [pedida] });
		}
		else {
			const suma = Array.from({ length: fila }, (_, i) => i + 1).join(' + ');
			this.paso(fila === 1 ? 'triangular.saltoUno' : 'triangular.salto', { fila, suma, salto, siguiente: fila + 1 },
				{ activo: [pedida], descartado: this.memoria.slice(0, salto) }, fila === 1 ? {} : { respuesta: this.opcionesDeSalto(fila) });
		}
		const posicion = salto + columna;
		this.calculo.paso = 'suma';
		this.contar('calculos');
		this.paso(columna === 0 ? 'cuenta.sinSuma' : 'cuenta.suma', { bloque: 'fila', otra: 'columna', delante: fila, dentro: columna, salto, posicion },
			{ activo: [valor, 'posicion'], descartado: this.memoria.slice(0, posicion) });
		return posicion;
	}

	/** La buena entre dos despistes: contar filas enteras y contar también la propia. */
	opcionesDeSalto(fila) {
		const salto = this.delanteDe(fila);
		const posibles = [...new Set([salto, fila * this.tamano, this.delanteDe(fila + 1)])].sort((a, b) => a - b);
		return { correcta: posibles.indexOf(salto), opciones: posibles.map(String) };
	}

	describir() {
		const filas = Array.from({ length: this.tamano }, (_, f) => Array.from({ length: f + 1 }, (__, c) => this.en(f, c).v).join(', '));
		return `Matriz triangular de ${this.tamano} por ${this.tamano}: ${filas.join('; ')}. En memoria, ${this.memoria.length} casillas en lugar de ${this.tamano ** 2}.`;
	}
}
