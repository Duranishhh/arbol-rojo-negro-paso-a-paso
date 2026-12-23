import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 7;
export const GASTOS_VISIBLES = 12;

/**
 * Lo que comparten las tres: llevar la cuenta de los movimientos. Un movimiento es
 * meter o sacar un dato de una pila o de una cola. Se apunta tres veces: en el dato
 * que se mueve, en el gasto de la operación y en el total.
 */
class ConDosPiezas extends Modelo {
	crear() {
		this.llegadas = 0;
		this.sale = null;
		this.gastos = [];
		this.total = 0;
		this.hechas = 0;
	}

	/** Empieza una operación: su gasto será la última barra de la gráfica. */
	empezarGasto() {
		this.hechas++;
		this.gastos = [...this.gastos, { id: this.id('g'), v: 0 }].slice(-GASTOS_VISIBLES);
	}

	/** Lo que lleva gastado la última operación; cero si todavía no se ha hecho ninguna. */
	get gasto() {
		return this.gastos.at(-1)?.v ?? 0;
	}

	mover(dato, veces = 1) {
		dato.movimientos += veces;
		this.gastos.at(-1).v += veces;
		this.total += veces;
		this.contar('movimientos', veces);
	}

	/** Un dato nuevo, o null si ya no cabe en el dibujo. */
	recibir(valor) {
		if (this.desdeFuera.length >= MAXIMO) {
			this.paso('tope', { maximo: MAXIMO });
			return null;
		}
		this.llegadas++;
		this.empezarGasto();
		return { ...this.dato(valor), turno: this.llegadas, movimientos: 0 };
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}
}

const porLlegada = (a, b) => a.turno - b.turno;

// ---- Una cola con dos pilas ---------------------------------------------------

/** Cada pila va de la base a la cima: la cima es el último del arreglo. */
export class ColaConDosPilas extends ConDosPiezas {
	crear() {
		super.crear();
		this.entrada = [];
		this.salida = [];
	}

	/** Del frente al final: la salida de la cima a la base y después la entrada de la base a la cima. */
	get enOrden() {
		return [...this.salida].reverse().concat(this.entrada);
	}

	/** La cola tal y como la ve quien la usa, también a mitad de un trasvase. */
	get desdeFuera() {
		return [...this.salida, ...this.entrada].sort(porLlegada);
	}

	encolar({ valor }) {
		const nuevo = this.recibir(valor);
		if (!nuevo) {
			return;
		}
		this.entrada.push(nuevo);
		this.mover(nuevo);
		this.paso('cola.encolar', { valor: nuevo }, { nuevo: [nuevo] }, this.salida.length > 0 && this.entrada.length === 1 ? { respuesta: 0 } : {});
	}

	desencolar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		const directa = this.salida.length > 0;
		if (!directa) {
			this.trasvasar();
		}
		const dato = this.sacarDeLaSalida();
		const respuesta = directa && this.entrada.length > 0 ? { respuesta: 0 } : {};
		this.paso(directa ? 'cola.sale.directa' : 'cola.sale', { valor: dato, gasto: this.gasto }, { borrar: [dato] }, respuesta);
		this.sale = null;
	}

	mirar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		if (this.salida.length === 0) {
			this.trasvasar();
		}
		const primero = this.salida.at(-1);
		this.paso('cola.mirar', { valor: primero }, { encontrado: [primero] });
	}

	estaVacia() {
		if (this.entrada.length + this.salida.length > 0) {
			return false;
		}
		this.paso('cola.vacia');
		return true;
	}

	/** Pasa todos los datos de la entrada a la salida, que tiene que estar vacía. */
	trasvasar() {
		const cuantos = this.entrada.length;
		const cima = this.entrada.at(-1);
		if (cuantos === 1) {
			this.paso('trasvase.inicio.unico', { valor: cima });
		} else {
			this.paso('trasvase.inicio', { cima }, {}, { respuesta: 1 });
		}
		while (this.entrada.length > 0) {
			const dato = this.entrada.pop();
			const debajo = this.salida.at(-1);
			this.salida.push(dato);
			this.mover(dato, 2);
			this.paso(this.claveDelTrasvase(cuantos), { valor: dato, debajo }, { activo: [dato] });
		}
	}

	claveDelTrasvase(cuantos) {
		if (cuantos === 1) {
			return 'trasvase.unico';
		}
		if (this.entrada.length === 0) {
			return 'trasvase.ultimo';
		}
		return this.salida.length === 1 ? 'trasvase.primero' : 'trasvase.sigue';
	}

	sacarDeLaSalida() {
		this.sale = this.salida.pop();
		this.mover(this.sale);
		return this.sale;
	}

	get valores() {
		return this.enOrden.map(d => d.v);
	}

	describir() {
		const valores = this.desdeFuera.map(d => d.v);
		if (valores.length === 0) {
			return 'Cola vacía: las dos pilas están vacías.';
		}
		const pila = datos => (datos.length ? [...datos].reverse().map(d => d.v).join(', ') : 'nadie');
		return `Cola de ${valores.length}, del frente al final: ${valores.join(', ')}. De la cima a la base, en la entrada: ${pila(this.entrada)}; en la salida: ${pila(this.salida)}.`;
	}
}

/** El error caro: después de cada salida se devuelve todo a la entrada. */
export class ColaDeIdaYVuelta extends ColaConDosPilas {
	desencolar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		this.trasvasar();
		const dato = this.sacarDeLaSalida();
		this.paso('vuelta.sale', { valor: dato }, { borrar: [dato] });
		this.sale = null;
		this.devolver();
	}

	mirar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		this.trasvasar();
		const primero = this.salida.at(-1);
		this.paso('vuelta.mirar', { valor: primero }, { encontrado: [primero] });
		this.devolver();
	}

	devolver() {
		if (this.salida.length === 0) {
			return;
		}
		const vuelven = [];
		while (this.salida.length > 0) {
			const dato = this.salida.pop();
			this.entrada.push(dato);
			this.mover(dato, 2);
			vuelven.push(dato);
		}
		this.paso('vuelta.devuelve', { gasto: this.gasto }, { activo: vuelven });
	}
}

// ---- Una pila con dos colas ---------------------------------------------------

const LA_OTRA = { A: 'B', B: 'A' };

/**
 * Cada cola va del frente al final. «enUso» es la que guarda los datos entre una
 * operación y otra; «salidos» cuenta los que ya la han dejado en esta operación,
 * para que los demás no se muevan de su sitio en el dibujo.
 */
export class PilaConDosColas extends ConDosPiezas {
	crear() {
		super.crear();
		this.colas = { A: [], B: [] };
		this.enUso = 'A';
		this.salidos = 0;
	}

	get auxiliar() {
		return LA_OTRA[this.enUso];
	}

	/** De la base a la cima: los que ya han pasado a la auxiliar llegaron antes. */
	get enOrden() {
		return [...this.colas[this.auxiliar], ...this.colas[this.enUso]];
	}

	get desdeFuera() {
		return this.enOrden;
	}

	apilar({ valor }) {
		const nuevo = this.recibir(valor);
		if (!nuevo) {
			return;
		}
		this.colas[this.enUso].push(nuevo);
		this.mover(nuevo);
		this.paso('pila.apilar', { valor: nuevo, cola: this.enUso }, { nuevo: [nuevo] });
	}

	desapilar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		const estabaSolo = this.colas[this.enUso].length === 1;
		this.apartarALosDemas();
		this.sale = this.sacarDelFrente();
		this.mover(this.sale);
		this.paso(estabaSolo ? 'pila.sale.unico' : 'pila.sale', { valor: this.sale, cola: this.enUso, gasto: this.gasto }, { borrar: [this.sale] });
		this.sale = null;
		if (!estabaSolo) {
			this.cambiarPapeles();
		}
		this.salidos = 0;
	}

	mirar() {
		if (this.estaVacia()) {
			return;
		}
		this.empezarGasto();
		const estabaSolo = this.colas[this.enUso].length === 1;
		this.apartarALosDemas();
		const cima = this.colas[this.enUso][0];
		this.paso(estabaSolo ? 'pila.mirar.unico' : 'pila.mirar', { valor: cima, cola: this.enUso }, { encontrado: [cima] });
		if (!estabaSolo) {
			this.pasarUno();
			this.paso('pila.mirar.pasa', { valor: cima, otra: this.auxiliar }, { activo: [cima] });
			this.cambiarPapeles();
		}
	}

	estaVacia() {
		if (this.enOrden.length > 0) {
			return false;
		}
		this.paso('pila.vacia');
		return true;
	}

	/** Pasa a la auxiliar a todos menos al último, que se queda solo en el frente. */
	apartarALosDemas() {
		const cola = this.colas[this.enUso];
		if (cola.length === 1) {
			return;
		}
		this.paso('pila.inicio', { ultimo: cola.at(-1), cola: this.enUso }, {}, { respuesta: 1 });
		while (cola.length > 1) {
			const anterior = this.colas[this.auxiliar].at(-1);
			const dato = this.pasarUno();
			this.paso(anterior ? 'pila.pasa.sigue' : 'pila.pasa', { valor: dato, anterior, cola: this.enUso, otra: this.auxiliar }, { activo: [dato] });
		}
	}

	pasarUno() {
		const dato = this.sacarDelFrente();
		this.colas[this.auxiliar].push(dato);
		this.mover(dato, 2);
		return dato;
	}

	sacarDelFrente() {
		this.salidos++;
		return this.colas[this.enUso].shift();
	}

	cambiarPapeles() {
		this.enUso = this.auxiliar;
		this.salidos = 0;
		this.paso('pila.cambio', { cola: this.enUso, otra: this.auxiliar }, { activo: ['puntero:en uso'] });
	}

	get valores() {
		return this.enOrden.map(d => d.v);
	}

	describir() {
		const { valores } = this;
		if (valores.length === 0) {
			return 'Pila vacía: las dos colas están vacías.';
		}
		const cola = datos => (datos.length ? datos.map(d => d.v).join(', ') : 'nadie');
		return `Pila de ${valores.length}, de la cima a la base: ${[...valores].reverse().join(', ')}. Del frente al final, en la cola A: ${cola(this.colas.A)}; en la B: ${cola(this.colas.B)}.`;
	}
}
