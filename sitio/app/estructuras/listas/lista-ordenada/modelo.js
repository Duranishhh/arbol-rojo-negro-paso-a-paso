import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO = 10;

/**
 * Lo que comparten la lista de valores y el polinomio: una lista simple que se
 * recorre con dos punteros, «anterior» y «actual», hasta dar con un sitio.
 */
class Ordenada extends Modelo {
	crear() {
		this.cabeza = null;
		this.tamano = 0;
		this.anterior = null;
		this.actual = null;
		// Un nodo fuera de la fila, dibujado junto al hueco donde va a entrar o del que sale.
		this.suelto = null;
		// Las dos listas y el resultado mientras se mezclan.
		this.mezcla = null;
	}

	get nodos() {
		const lista = [];
		for (let n = this.cabeza; n; n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	/** Un nodo tal como se nombra en las frases, enlazado con su dibujo. */
	ver(n) {
		return n && { texto: this.nombre(n), id: n.id };
	}

	// ---- Recorrer con dos punteros --------------------------------------------

	empezar() {
		this.anterior = null;
		this.actual = this.cabeza;
	}

	avanzar() {
		this.anterior = this.actual;
		this.actual = this.actual.sig;
	}

	terminar() {
		this.anterior = null;
		this.actual = null;
	}

	/** El nodo nuevo espera encima del hueco que hay delante de «actual». */
	reservar(nuevo) {
		this.empezar();
		this.suelto = { nodo: nuevo, junto: this.actual };
		this.contar('reservas');
		this.paso('insertar.nuevo', { valor: this.ver(nuevo) }, { nuevo: [nuevo] });
	}

	/** Engancha el nodo entre «anterior» y «actual». Cualquiera de los dos puede faltar. */
	enganchar(nuevo) {
		const { anterior: a, actual: b } = this;
		if (b) {
			nuevo.sig = b;
			this.contar('enlaces');
			this.paso('insertar.suSiguiente', { valor: this.ver(nuevo), b: this.ver(b) }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
		}
		this.terminar();
		if (a) {
			a.sig = nuevo;
		}
		else {
			this.cabeza = nuevo;
		}
		this.contar('enlaces');
		this.suelto = null;
		this.tamano++;
		const caso = a ? (b ? 'enMedio' : 'alFinal') : (b ? 'alInicio' : 'unico');
		this.paso(`insertar.${caso}`, { valor: this.ver(nuevo), a: this.ver(a), b: this.ver(b) }, { nuevo: [nuevo], activo: a ? [`${a.id}.sig`] : [] });
	}

	/** Quita «actual»: quien lo señalaba pasa a señalar al siguiente. */
	quitar() {
		const { anterior: a, actual: n } = this;
		const b = n.sig;
		this.terminar();
		this.suelto = { nodo: n, junto: b };
		if (a) {
			a.sig = b;
		}
		else {
			this.cabeza = b;
		}
		this.tamano--;
		this.contar('enlaces');
		this.paso(a ? 'eliminar.salta' : b ? 'eliminar.primero' : 'eliminar.unico', { nodo: this.ver(n), a: this.ver(a), b: this.ver(b) }, { borrar: [n], activo: a ? [`${a.id}.sig`] : [] });
		this.suelto = null;
		this.paso('eliminar.fin', { nodo: { texto: this.nombre(n) }, tamano: this.tamano });
	}

	// ---- Dos listas en una ----------------------------------------------------

	/** Prepara las dos listas de entrada. La cabeza se irá al resultado, aún vacío. */
	ponerFrenteAFrente(otros) {
		otros.forEach((n, i) => { n.sig = otros[i + 1] || null; });
		const a = this.nodos;
		this.mezcla = { a, b: otros, hechos: [], liberados: [], enA: this.cabeza, enB: otros[0], caben: this.cuantosCaben(a, otros) };
		this.cabeza = null;
		this.tamano += otros.length;
	}

	/** Lo más larga que puede acabar siendo la mezcla. Sirve para centrar el dibujo. */
	cuantosCaben(a, b) {
		return a.length + b.length;
	}

	/** Pasa al resultado el nodo que toca de una de las listas y avanza en ella. */
	pasar(cual) {
		const { mezcla } = this;
		const n = mezcla[cual];
		this.engancharAlResultado(n);
		mezcla[cual] = n.sig;
		mezcla.hechos.push(n);
		return n;
	}

	engancharAlResultado(n) {
		const cola = this.mezcla.hechos.at(-1);
		if (cola) {
			cola.sig = n;
		}
		else {
			this.cabeza = n;
		}
		this.contar('enlaces');
	}

	/** Si a una lista se le acaban los nodos, lo que queda de la otra pasa entero. */
	pasarElResto(clave) {
		const { mezcla } = this;
		const cual = mezcla.enA ? 'enA' : 'enB';
		const resto = [];
		for (let n = mezcla[cual]; n; n = n.sig) {
			resto.push(n);
		}
		if (resto.length === 0) {
			return;
		}
		this.engancharAlResultado(resto[0]);
		mezcla[cual] = null;
		mezcla.hechos.push(...resto);
		this.paso(clave, { cual: cual === 'enA' ? this.nombres[0] : this.nombres[1], otra: cual === 'enA' ? this.nombres[1] : this.nombres[0], primero: this.ver(resto[0]) }, { activo: resto });
	}

	vaciar() {
		if (!this.cabeza) {
			this.paso('vacia');
			return;
		}
		this.crear();
		this.paso('vaciar');
	}
}

// ---- Lista de valores ------------------------------------------------------------

export class ListaOrdenada extends Ordenada {
	get nombres() { return ['A', 'B']; }

	nombre(n) {
		return mostrar(n.v);
	}

	nodo(valor) {
		return { id: this.id(), v: valor, sig: null };
	}

	/** Avanza mientras lo que hay no sea mayor. Los iguales se dejan delante. */
	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const nuevo = this.nodo(valor);
		this.reservar(nuevo);
		while (this.actual && this.actual.v <= valor) {
			this.contar('comparaciones');
			this.paso(this.actual.v === valor ? 'insertar.igual' : 'insertar.sigue', { valor: nuevo, actual: this.actual }, { nuevo: [nuevo], comparando: [this.actual] }, { respuesta: 0 });
			this.avanzar();
			this.suelto.junto = this.actual;
		}
		if (this.actual) {
			this.contar('comparaciones');
			this.paso('insertar.para', { valor: nuevo, actual: this.actual }, { nuevo: [nuevo], comparando: [this.actual] }, { respuesta: 1 });
		}
		else if (this.anterior) {
			this.paso('insertar.seAcaba', { valor: nuevo, ultimo: this.anterior }, { nuevo: [nuevo] });
		}
		this.enganchar(nuevo);
	}

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { valor: n, pasos: this.cuenta.comparaciones }, { encontrado: [n] });
		}
		this.terminar();
	}

	/** Para al encontrarlo o en el primero que sea mayor. */
	localizar(valor) {
		if (!this.cabeza) {
			this.paso('vacia');
			return null;
		}
		for (this.empezar(); this.actual; this.avanzar()) {
			const { actual } = this;
			this.contar('comparaciones');
			if (actual.v === valor) {
				this.paso('buscar.igual', { valor, actual }, { comparando: [actual] }, { respuesta: 1 });
				return actual;
			}
			if (actual.v > valor) {
				const detras = this.nodos.slice(this.nodos.indexOf(actual) + 1);
				this.paso('buscar.mayor', { valor, actual }, { comparando: [actual], descartado: detras }, { respuesta: 2 });
				return null;
			}
			this.paso('buscar.menor', { valor, actual }, { comparando: [actual] }, { respuesta: 0 });
		}
		this.paso('buscar.fin', { valor, ultimo: this.anterior });
		return null;
	}

	eliminar({ valor }) {
		if (this.localizar(valor)) {
			this.quitar();
		}
		this.terminar();
	}

	/** Los iguales están siempre juntos, así que basta con mirar al de al lado. */
	quitarRepetidos() {
		if (this.tamano < 2) {
			this.paso('repetidos.nada');
			return;
		}
		let quitados = 0;
		this.actual = this.cabeza;
		while (this.actual.sig) {
			const { actual } = this;
			const { sig } = actual;
			this.contar('comparaciones');
			if (actual.v !== sig.v) {
				this.paso('repetidos.distintos', { actual, sig }, { comparando: [actual, sig] });
				this.actual = sig;
				continue;
			}
			this.suelto = { nodo: sig, junto: sig.sig };
			actual.sig = sig.sig;
			this.tamano--;
			quitados++;
			this.contar('enlaces');
			this.paso('repetidos.salta', { actual, sig, b: sig.sig }, { borrar: [sig], activo: [`${actual.id}.sig`] });
			this.suelto = null;
		}
		this.actual = null;
		this.paso('repetidos.fin', { quitados, valores: this.nodos.map(n => n.v) });
	}

	/** Compara siempre los dos primeros que quedan: el menor pasa al resultado. */
	mezclar({ otra }) {
		if (this.tamano + otra.length > MAXIMO) {
			this.paso('mezclar.noCabe', { maximo: MAXIMO, quedan: MAXIMO - this.tamano });
			return;
		}
		this.ponerFrenteAFrente([...otra].sort((x, y) => x - y).map(v => this.nodo(v)));
		const { mezcla } = this;
		this.paso(mezcla.enA ? 'mezclar.dos' : 'mezclar.vacia', { b: mezcla.b.map(n => n.v) }, { activo: [mezcla.enA, mezcla.enB] });
		while (mezcla.enA && mezcla.enB) {
			const { enA: a, enB: b } = mezcla;
			this.contar('comparaciones');
			const cual = a.v <= b.v ? 'enA' : 'enB';
			const elegido = this.pasar(cual);
			this.paso(a.v === b.v ? 'mezclar.empate' : 'mezclar.menor', { a, b, elegido, otro: cual === 'enA' ? b : a },
				{ activo: [elegido], comparando: [cual === 'enA' ? b : a] }, { respuesta: cual === 'enA' ? 0 : 1 });
		}
		this.pasarElResto('mezclar.resto');
		this.mezcla = null;
		this.paso('mezclar.fin', { valores: this.nodos.map(n => n.v), pasos: this.cuenta.comparaciones || 0 }, { encontrado: this.nodos });
	}

	describir() {
		if (this.mezcla) {
			return `Mezclando las listas A y B. Ya en la mezcla: ${this.mezcla.hechos.map(x => x.v).join(', ') || 'ninguno'}.`;
		}
		const n = this.nodos;
		return n.length === 0 ? 'Lista vacía: la cabeza es nula.' : `Lista ordenada con ${n.length === 1 ? 'un nodo' : `${n.length} nodos`}: ${n.map(x => x.v).join(', ')}.`;
	}
}

// ---- Polinomio -------------------------------------------------------------------

const ELEVADO = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** La parte de la equis: x⁴, x² … y x⁰, que vale 1. */
export const potencia = exponente => `x${ELEVADO[exponente]}`;

/** Un término como se escribe a mano: 3x⁴, −x, 4. */
export function escribirTermino({ coeficiente, exponente }) {
	const equis = exponente === 0 ? '' : exponente === 1 ? 'x' : potencia(exponente);
	const numero = Math.abs(coeficiente) === 1 && equis ? (coeficiente < 0 ? '−' : '') : mostrar(coeficiente);
	return numero + equis;
}

/** Los términos seguidos: 3x⁴ − 2x² + 1. */
export function escribirPolinomio(terminos) {
	return terminos.map((t, i) => {
		const sinSigno = escribirTermino({ ...t, coeficiente: Math.abs(t.coeficiente) });
		return i === 0 ? escribirTermino(t) : ` ${t.coeficiente < 0 ? '−' : '+'} ${sinSigno}`;
	}).join('') || '0';
}

const EQUIS = `x(?:\\^?[0-9${ELEVADO}])?`;
const TERMINO = `(?:\\d{1,2}(?:${EQUIS})?|${EQUIS})`;
export const PATRON_POLINOMIO = new RegExp(`^\\s*[-−+]?\\s*${TERMINO}(?:\\s*[-−+]\\s*${TERMINO})*\\s*$`, 'i');

/** Lee «5x3 - 2x2 + 4» y lo devuelve ordenado, con cada exponente una sola vez. */
export function leerPolinomio(texto) {
	const suma = new Map();
	for (const [, signo, cifras, equis, elevado] of texto.replace(/\s/g, '').matchAll(/([-−+]?)(\d*)(x?)\^?([\d⁰¹²³⁴⁵⁶⁷⁸⁹]?)/gi)) {
		if (!cifras && !equis) {
			continue;
		}
		const coeficiente = (cifras ? Number(cifras) : 1) * (signo === '-' || signo === '−' ? -1 : 1);
		const exponente = !equis ? 0 : elevado === '' ? 1 : ELEVADO.includes(elevado) ? ELEVADO.indexOf(elevado) : Number(elevado);
		suma.set(exponente, (suma.get(exponente) || 0) + coeficiente);
	}
	return [...suma].filter(([, c]) => c !== 0).sort(([x], [y]) => y - x).map(([exponente, coeficiente]) => ({ coeficiente, exponente }));
}

/** Cada nodo es un término y van de mayor a menor exponente. */
export class Polinomio extends Ordenada {
	get nombres() { return ['P', 'Q']; }

	nodo({ coeficiente, exponente }) {
		return { id: this.id(), coeficiente, exponente, sig: null };
	}

	nombre(n) {
		return escribirTermino(n);
	}

	agregar({ coeficiente, exponente }) {
		if (coeficiente === 0) {
			this.paso('agregar.nada');
			return;
		}
		const nuevo = this.nodo({ coeficiente, exponente });
		this.reservar(nuevo);
		while (this.actual && this.actual.exponente > exponente) {
			this.comparar('agregar.sigue', nuevo, 0);
			this.avanzar();
			this.suelto.junto = this.actual;
		}
		if (this.actual?.exponente === exponente) {
			this.comparar('agregar.igual', nuevo, 1);
			this.juntar(nuevo);
			return;
		}
		if (this.actual) {
			this.comparar('agregar.para', nuevo, 2);
		}
		else if (this.anterior) {
			this.paso('agregar.seAcaba', { valor: this.ver(nuevo) }, { nuevo: [nuevo] });
		}
		this.enganchar(nuevo);
	}

	comparar(clave, nuevo, respuesta) {
		const { actual } = this;
		this.contar('comparaciones');
		this.paso(clave, { valor: this.ver(nuevo), actual: this.ver(actual), potencia: potencia(nuevo.exponente), suyo: actual.exponente }, { nuevo: [nuevo], comparando: [actual] }, { respuesta });
	}

	/** Mismo exponente: se suman los coeficientes en el nodo que ya estaba. */
	juntar(nuevo) {
		const { actual } = this;
		const cuenta = { antes: actual.coeficiente, mas: nuevo.coeficiente };
		actual.coeficiente += nuevo.coeficiente;
		this.suelto = null;
		this.contar('calculos');
		if (actual.coeficiente === 0) {
			this.paso('agregar.cero', { suma: sumaEscrita(cuenta), potencia: potencia(actual.exponente) }, { error: [actual] });
			this.quitar();
			return;
		}
		this.paso('agregar.junta', { suma: sumaEscrita(cuenta), total: actual.coeficiente, termino: this.ver(actual) }, { activo: [actual] });
		this.terminar();
	}

	/** Coeficiente de una potencia. Si no hay nodo para ella, es 0. */
	consultar({ exponente }) {
		const busca = potencia(exponente);
		if (!this.cabeza) {
			this.paso('consultar.vacio', { busca });
			return;
		}
		for (this.empezar(); this.actual; this.avanzar()) {
			const { actual } = this;
			this.contar('comparaciones');
			if (actual.exponente === exponente) {
				this.paso('consultar.esta', { busca, actual: potencia(actual.exponente), coeficiente: actual.coeficiente }, { encontrado: [actual] }, { respuesta: 1 });
				this.terminar();
				return;
			}
			if (actual.exponente < exponente) {
				this.paso('consultar.falta', { busca, actual: potencia(actual.exponente) }, { comparando: [actual] }, { respuesta: 2 });
				this.terminar();
				return;
			}
			this.paso('consultar.sigue', { busca, actual: potencia(actual.exponente) }, { comparando: [actual] }, { respuesta: 0 });
		}
		this.paso('consultar.fin', { busca });
		this.terminar();
	}

	/** La misma mezcla de dos listas, salvo que los exponentes iguales se suman. */
	sumar({ otro }) {
		const terminos = leerPolinomio(otro);
		if (terminos.length === 0) {
			this.paso('sumar.nada');
			return;
		}
		this.ponerFrenteAFrente(terminos.map(t => this.nodo(t)));
		const { mezcla } = this;
		this.paso(mezcla.enA ? 'sumar.dos' : 'sumar.vacia', { q: escribirPolinomio(terminos) }, { activo: [mezcla.enA, mezcla.enB] });
		while (mezcla.enA && mezcla.enB) {
			const { enA: p, enB: q } = mezcla;
			const datos = { p: this.ver(p), q: this.ver(q) };
			this.contar('comparaciones');
			if (p.exponente === q.exponente) {
				this.paso('sumar.iguales', { ...datos, potencia: potencia(p.exponente) }, { comparando: [p, q] }, { respuesta: 2 });
				this.fundir(p, q);
				continue;
			}
			const cual = p.exponente > q.exponente ? 'enA' : 'enB';
			const elegido = this.pasar(cual);
			this.paso('sumar.mayor', { ...datos, elegido: this.ver(elegido), otro: this.ver(elegido === p ? q : p) }, { activo: [elegido], comparando: [elegido === p ? q : p] }, { respuesta: cual === 'enA' ? 0 : 1 });
		}
		this.pasarElResto('sumar.resto');
		this.mezcla = null;
		this.paso(this.cabeza ? 'sumar.fin' : 'sumar.vacio', { suma: escribirPolinomio(this.nodos) }, { encontrado: this.nodos });
	}

	cuantosCaben(a, b) {
		return new Set([...a, ...b].map(n => n.exponente)).size;
	}

	/** Dos términos con el mismo exponente quedan en uno, o en ninguno si se anulan. */
	fundir(p, q) {
		const suma = sumaEscrita({ antes: p.coeficiente, mas: q.coeficiente });
		p.coeficiente += q.coeficiente;
		this.contar('calculos');
		this.liberarDe('enB', q);
		if (p.coeficiente === 0) {
			this.liberarDe('enA', p);
			this.paso('sumar.anula', { suma, potencia: potencia(p.exponente) }, {}, { respuesta: 1 });
			return;
		}
		this.pasar('enA');
		this.paso('sumar.junta', { suma, total: p.coeficiente, termino: this.ver(p) }, { activo: [p] }, { respuesta: 0 });
	}

	/** Quita el primer nodo de una lista de entrada sin dejar a nadie señalándolo. */
	liberarDe(cual, n) {
		const { mezcla } = this;
		const cola = mezcla.hechos.at(-1);
		if (cola?.sig === n) {
			cola.sig = n.sig;
		}
		mezcla[cual] = n.sig;
		mezcla.liberados.push(n);
		this.tamano--;
	}

	describir() {
		if (this.mezcla) {
			return `Sumando P y Q. Lo que ya está en la suma: ${escribirPolinomio(this.mezcla.hechos)}.`;
		}
		return this.cabeza ? `Polinomio ${escribirPolinomio(this.nodos)}, con ${this.tamano === 1 ? 'un término' : `${this.tamano} términos`}.` : 'Polinomio 0: la lista está vacía.';
	}
}

/** «2 + (−2) = 0», con el paréntesis solo cuando hace falta. */
function sumaEscrita({ antes, mas }) {
	return `${mostrar(antes)} + ${mas < 0 ? `(${mostrar(mas)})` : mostrar(mas)} = ${mostrar(antes + mas)}`;
}
