import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

const LA_OTRA = { A: 'B', B: 'A' };
/** Hacia dónde crece cada pila: A, hacia la derecha; B, hacia la izquierda. */
const SENTIDO = { A: 1, B: -1 };

/**
 * Dos pilas en el mismo arreglo. La base de A es la primera casilla y la de B, la
 * última, así que crecen una hacia la otra. «cima» guarda la posición del último
 * valor de cada una; con la pila vacía queda justo fuera: −1 en A y n en B.
 *
 * «fuera» es el valor que está encima del arreglo: el que llega o el que sale.
 * Su «posicion» solo dice sobre qué casilla se dibuja.
 */
class DosPilas extends Modelo {
	crear({ capacidad = 8 } = {}) {
		this.casillas = Array(capacidad).fill(null);
		this.cima = { A: -1, B: capacidad };
		this.fuera = null;
	}

	// ---- Medidas --------------------------------------------------------------

	/** Lo que marca la cima de una pila vacía: una posición que no existe. */
	inicioDe(pila) {
		return pila === 'A' ? -1 : this.casillas.length;
	}

	cuantos(pila) {
		return Math.abs(this.cima[pila] - this.inicioDe(pila));
	}

	get libres() {
		return this.cima.B - this.cima.A - 1;
	}

	/** Las posiciones de una pila, de la base a la cima. */
	posiciones(pila) {
		return Array.from({ length: this.cuantos(pila) }, (_, i) => this.inicioDe(pila) + SENTIDO[pila] * (i + 1));
	}

	/** Los datos de una pila, de la base a la cima. Un hueco momentáneo no cuenta. */
	datosDe(pila) {
		return this.posiciones(pila).map(i => this.casillas[i]).filter(Boolean);
	}

	valores(pila) {
		return this.datosDe(pila).map(d => d.v);
	}

	// ---- Operaciones ----------------------------------------------------------

	apilarA({ valor }) {
		this.apilar('A', valor);
	}

	apilarB({ valor }) {
		this.apilar('B', valor);
	}

	desapilarA() {
		this.desapilar('A');
	}

	desapilarB() {
		this.desapilar('B');
	}

	apilar(pila, v) {
		const valor = this.dato(v);
		this.fuera = { dato: valor, papel: 'llega', posicion: this.cima[pila] };
		this.paso(this.claveAlLlegar, { valor, pila }, { nuevo: [valor] });
		if (this.cabeEn(pila)) {
			this.moverCima(pila);
			this.guardar(pila, valor);
		}
		else {
			this.fuera.papel = 'no cabe';
			this.rechazar(pila, valor);
		}
		this.fuera = null;
	}

	moverCima(pila) {
		const [antes, primera] = [this.cima[pila], this.cuantos(pila) === 0];
		const posicion = antes + SENTIDO[pila];
		this.cima[pila] = posicion;
		this.fuera.posicion = posicion;
		const clave = `avanza.${pila}${primera ? '.primera' : ''}`;
		this.paso(clave, { pila, posicion, antes }, { nuevo: [this.fuera.dato], activo: [`a[${posicion}]`] }, { respuesta: pila === 'A' ? 0 : 1 });
	}

	guardar(pila, valor) {
		this.casillas[this.cima[pila]] = valor;
		this.fuera = null;
		this.contar('movimientos');
		this.paso(this.claveAlGuardar(pila), { valor, pila, posicion: this.cima[pila] }, { nuevo: [valor] });
	}

	desapilar(pila) {
		const otra = LA_OTRA[pila];
		if (this.cuantos(pila) === 0) {
			this.contarVacia(pila, otra);
			return;
		}
		const posicion = this.cima[pila];
		const valor = this.casillas[posicion];
		const base = this.datosDe(pila)[0];
		this.casillas[posicion] = null;
		this.fuera = { dato: valor, papel: 'sale', posicion };
		this.contar('movimientos');
		this.paso('sale', { valor, pila, base }, { borrar: [valor] }, this.preguntarCual(pila, base, valor));
		this.fuera = null;
		this.cima[pila] -= SENTIDO[pila];
		this.contarLoQueQueda(pila, valor);
	}

	/** ¿Sale la base o la cima? Se ofrecen como se ven en el arreglo, de izquierda a derecha. */
	preguntarCual(pila, base, cima) {
		if (base.v === cima.v) {
			return {};
		}
		return { respuesta: pila === 'A' ? { correcta: 1, opciones: ['{base}', '{valor}'] } : { correcta: 0, opciones: ['{valor}', '{base}'] } };
	}

	contarLoQueQueda(pila, valor) {
		const cima = this.casillas[this.cima[pila]];
		if (cima) {
			this.paso(this.claveAlSoltar, { pila, posicion: this.cima[pila], cima, valor: { texto: valor.v } }, { activo: [cima] });
		}
		else {
			this.paso('queda.vacia', { pila, marca: this.cima[pila] });
		}
	}

	contarVacia(pila, otra) {
		const ajeno = this.casillas[this.cima[otra]];
		const datos = { pila, otra, marca: this.cima[pila], ajeno };
		if (ajeno) {
			this.paso('vacia.peroLaOtraNo', datos, {}, { respuesta: 1 });
		}
		else {
			this.paso('vacia', datos);
		}
	}

	mirar() {
		const [a, b] = [this.casillas[this.cima.A], this.casillas[this.cima.B]];
		if (a && b) {
			this.paso('mirar.dos', { a, b }, { encontrado: [a, b] });
		}
		else if (a || b) {
			this.paso('mirar.una', { cima: a || b, pila: a ? 'A' : 'B', otra: a ? 'B' : 'A' }, { encontrado: [a || b] });
		}
		else {
			this.paso('mirar.ninguna');
		}
	}

	vaciar() {
		if (this.cuantos('A') + this.cuantos('B') === 0) {
			this.paso('vaciar.nada');
			return;
		}
		this.crear({ capacidad: this.casillas.length });
		this.paso('vaciar', { ultima: this.casillas.length });
	}

	describir() {
		const contar = pila => {
			const valores = this.valores(pila).reverse();
			return `Pila ${pila}: ${valores.length ? `${valores.map(mostrar).join(', ')}, de la cima a la base` : 'vacía'}.`;
		};
		return `${contar('A')} ${contar('B')} Casillas libres: ${this.libres}.`;
	}
}

// ---- El hueco es de las dos ---------------------------------------------------

export class PilasEnfrentadas extends DosPilas {
	/** Solo está lleno cuando las dos cimas son vecinas. */
	cabeEn() {
		return this.cima.A + 1 < this.cima.B;
	}

	rechazar(pila, valor) {
		const vecina = this.casillas[this.cima[LA_OTRA[pila]]];
		const datos = { valor, pila, otra: LA_OTRA[pila], vecina };
		this.paso(vecina ? 'lleno.juntas' : 'lleno.unaSola', datos, { borrar: [valor] }, vecina ? { respuesta: 1 } : {});
	}

	claveAlGuardar(pila) {
		if (!this.cabeEn()) {
			return 'guarda.seTocan';
		}
		return this.cuantos(pila) === this.casillas.length / 2 + 1 ? 'guarda.pasaDeLaMitad' : 'guarda';
	}

	get claveAlLlegar() {
		return 'llega.comun';
	}

	get claveAlSoltar() {
		return 'suelta.comun';
	}
}

// ---- Cada una con su mitad ----------------------------------------------------

export class PilasConMitad extends DosPilas {
	get mitad() {
		return this.casillas.length / 2;
	}

	cabeEn(pila) {
		return this.cuantos(pila) < this.mitad;
	}

	rechazar(pila, valor) {
		const otra = LA_OTRA[pila];
		const libres = this.mitad - this.cuantos(otra);
		const datos = { valor, pila, otra, libres };
		if (libres > 0) {
			this.paso('lleno.mitad', datos, { borrar: [valor] }, { respuesta: 1 });
		}
		else {
			this.paso('lleno.mitades', datos, { borrar: [valor] });
		}
	}

	claveAlGuardar(pila) {
		return this.cabeEn(pila) ? 'guarda' : 'guarda.llenaSuMitad';
	}

	get claveAlLlegar() {
		return 'llega.propia';
	}

	get claveAlSoltar() {
		return 'suelta.propia';
	}
}
