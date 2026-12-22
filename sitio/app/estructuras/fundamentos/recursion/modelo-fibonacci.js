import { ConPila } from './modelo.js';

/** El mayor puesto que cabe dibujado como árbol. */
export const MAXIMO = 6;

export const nombre = n => `F${'₀₁₂₃₄₅₆₇₈₉'[n]}`;

export class Fibonacci extends ConPila {
	crear() {
		super.crear();
		this.raiz = null;
		// Resultados apuntados, del puesto 2 en adelante. Nulo si no se usa cuaderno.
		this.cuaderno = null;
	}

	calcular({ n }) {
		this.empezar(n, false);
		this.paso('fib.pide', { f: ficha(this.raiz), n }, { activo: [this.raiz, this.cima] });
		this.terminar('fib');
	}

	recordar({ n }) {
		this.empezar(n, true);
		this.paso('memo.pide', { f: ficha(this.raiz), n }, { activo: [this.raiz, this.cima] });
		this.terminar('memo');
	}

	empezar(n, conCuaderno) {
		this.marcos = [];
		this.cuaderno = conCuaderno ? Array(Math.max(1, n - 1)).fill(null) : null;
		this.raiz = this.planear(n);
		this.llamar(this.raiz);
	}

	/**
	 * El árbol entero de lo que se va a pedir. Se prepara antes para que el dibujo
	 * no se mueva al crecer; solo se ven las llamadas ya hechas.
	 */
	planear(n, repetida = false) {
		const nodo = { id: this.id(), n, valor: null, hecha: false, clase: repetida ? 'repetida' : n < 2 ? 'base' : 'nueva', hijos: [] };
		if (n >= 2) {
			// El segundo sumando ya salió por la rama del primero, si no es un caso base.
			const yaSalio = n - 2 >= 2 && !repetida;
			const segundo = yaSalio && this.cuaderno
				? { id: this.id(), n: n - 2, valor: null, hecha: false, clase: 'apuntada', hijos: [] }
				: this.planear(n - 2, repetida || yaSalio);
			nodo.hijos = [this.planear(n - 1, repetida), segundo];
		}
		return nodo;
	}

	// ---- Llamar y volver ------------------------------------------------------

	llamar(nodo) {
		nodo.hecha = true;
		if (nodo.clase === 'repetida') {
			this.contar('repetidas');
		}
		return this.apilar({ n: nodo.n, nodo, sumandos: [null, null], resultado: null });
	}

	/** Anota cuánto vale una llamada, en su marco y en el árbol. */
	valer(marco, dato) {
		marco.resultado = dato;
		marco.nodo.valor = dato.v;
	}

	/** Lleva hasta el final la llamada de la cima: pide los dos sumandos y suma. */
	resolver(marco) {
		this.pedirPrimero(marco);
		this.pedirSegundo(marco);
		if (this.cuaderno) {
			this.apuntar(marco);
		}
	}

	pedirPrimero(marco) {
		const [a, b] = marco.nodo.hijos;
		const menor = this.llamar(a);
		const datos = { f: ficha(marco.nodo), a: ficha(a), b: { texto: nombre(b.n) } };
		if (a.n < 2) {
			this.valer(menor, this.dato(a.n));
			this.paso('fib.base', datos, { activo: [a, menor], nuevo: [menor.resultado] });
		}
		else {
			this.paso('fib.encarga', datos, { activo: [a, menor] }, marco.nodo === this.raiz ? { respuesta: 1 } : {});
			this.resolver(menor);
		}
		marco.sumandos[0] = this.desapilar().resultado;
		this.paso('fib.primero', { ...datos, v: marco.sumandos[0] }, { activo: [marco.nodo, marco], nuevo: [marco.sumandos[0]] }, a.n < 2 ? { respuesta: 0 } : {});
	}

	pedirSegundo(marco) {
		const b = marco.nodo.hijos[1];
		const menor = this.llamar(b);
		const datos = { f: ficha(marco.nodo), b: ficha(b) };
		if (b.clase === 'base') {
			this.valer(menor, this.dato(b.n));
			this.paso('fib.otroBase', { ...datos, v: b.n }, { activo: [b, menor], nuevo: [menor.resultado] });
		}
		else if (b.clase === 'apuntada') {
			this.valer(menor, this.copia(this.cuaderno[b.n - 2]));
			this.contar('lecturas');
			this.paso('memo.mira', { ...datos, v: b.valor }, { activo: [b, menor], encontrado: [this.cuaderno[b.n - 2]] }, { respuesta: 1 });
		}
		else {
			this.paso('fib.repite', datos, { activo: [b, menor] }, { respuesta: 0 });
			this.repetir(menor);
		}
		marco.sumandos[1] = this.desapilar().resultado;
		const [x, y] = marco.sumandos;
		this.valer(marco, this.dato(x.v + y.v));
		this.contar('calculos');
		this.paso('fib.suma', { ...datos, x, y, v: marco.resultado }, { activo: [marco.nodo, marco], nuevo: [marco.resultado] });
	}

	/** Todo lo que cuelga de aquí ya se vio paso a paso: se repite de una vez. */
	repetir(marco) {
		const antes = this.cuenta.llamadas;
		const rehacer = nodo => {
			nodo.hijos.forEach(h => {
				h.hecha = true;
				this.contar('llamadas');
				this.contar('repetidas');
				rehacer(h);
			});
			nodo.valor = nodo.n < 2 ? nodo.n : nodo.hijos[0].valor + nodo.hijos[1].valor;
			if (nodo.n >= 2) {
				this.contar('calculos');
			}
		};
		rehacer(marco.nodo);
		marco.sumandos = marco.nodo.hijos.map(h => this.dato(h.valor));
		this.valer(marco, this.dato(marco.nodo.valor));
		this.paso('fib.repetido', { b: ficha(marco.nodo), llamadas: this.cuenta.llamadas - antes + 1, v: marco.resultado }, { activo: [marco.nodo, marco], nuevo: [marco.resultado] });
	}

	apuntar(marco) {
		const nota = this.copia(marco.resultado);
		this.cuaderno[marco.n - 2] = nota;
		this.paso('memo.apunta', { f: ficha(marco.nodo), v: nota }, { activo: [marco], nuevo: [nota] });
	}

	/** Resuelve la primera llamada, vacía la pila y echa cuentas. */
	terminar(modo) {
		const marco = this.cima;
		const { n } = marco;
		if (n < 2) {
			this.valer(marco, this.dato(n));
			this.paso('fib.soloBase', { f: ficha(this.raiz), v: marco.resultado }, { activo: [this.raiz, marco], nuevo: [marco.resultado] });
		}
		else {
			this.resolver(marco);
		}
		this.desapilar();
		const sin = llamadasSinCuaderno(n);
		const { llamadas, repetidas = 0 } = this.cuenta;
		const sirvio = modo === 'memo' ? llamadas < sin : repetidas > 0;
		this.paso(`${modo}.${sirvio ? 'fin' : 'finPoco'}`, { f: ficha(this.raiz), v: this.raiz.valor, llamadas, repetidas, sin }, { encontrado: [this.raiz] });
	}

	/** Las llamadas hechas hasta ahora, en el orden en que se pidieron. */
	hechas(nodo = this.raiz) {
		return nodo?.hecha ? [nodo, ...nodo.hijos.flatMap(h => this.hechas(h))] : [];
	}

	describir() {
		if (!this.raiz) {
			return 'Pila de llamadas vacía. No se ha pedido nada.';
		}
		const pila = this.marcos.length ? `Pila de llamadas, de cima a base: ${this.marcos.map(m => nombre(m.n)).reverse().join(', ')}.` : 'Pila de llamadas vacía.';
		const { n, valor } = this.raiz;
		return `${pila} Llamadas en el árbol: ${this.hechas().length}.${valor === null ? '' : ` ${nombre(n)} vale ${valor}.`}`;
	}
}

/** Una llamada, citada en una frase por su nombre. */
const ficha = nodo => ({ texto: nombre(nodo.n), id: nodo.id });

export function llamadasSinCuaderno(n) {
	return n < 2 ? 1 : 1 + llamadasSinCuaderno(n - 1) + llamadasSinCuaderno(n - 2);
}
