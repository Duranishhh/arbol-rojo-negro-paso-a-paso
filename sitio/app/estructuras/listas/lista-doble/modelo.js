import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 12;

/**
 * Lista doble con cabeza y cola. Mientras se inserta o se borra, el nodo que
 * está fuera de la fila vive en «sueltos», para que se vea a qué apunta.
 */
export class ListaDoble extends Modelo {
	crear() {
		this.cabeza = null;
		this.cola = null;
		this.tamano = 0;
		this.sueltos = [];
	}

	get nodos() {
		const lista = [];
		for (let n = this.cabeza; n && !lista.includes(n); n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	// ---- Insertar -------------------------------------------------------------

	insertarInicio({ valor }) {
		this.insertarEntre(valor, null, this.cabeza);
	}

	insertarFinal({ valor }) {
		this.insertarEntre(valor, this.cola, null);
	}

	insertarEn({ valor, posicion }) {
		if (this.lleno()) {
			return;
		}
		if (posicion === 0 || posicion === this.tamano) {
			this.paso('posicion.extremo', { posicion, extremo: posicion === 0 ? 'cabeza' : 'cola' });
			this.insertarEntre(valor, posicion === 0 ? null : this.cola, posicion === 0 ? this.cabeza : null);
			return;
		}
		const siguiente = this.irA(posicion);
		this.insertarEntre(valor, siguiente.ant, siguiente);
	}

	/** Cuatro enlaces: primero los dos del nodo nuevo, después los de sus vecinos. */
	insertarEntre(valor, a, b) {
		if (this.lleno()) {
			return;
		}
		const nuevo = { id: this.id(), v: valor, ant: null, sig: null };
		this.sueltos = [{ nodo: nuevo, junto: b }];
		this.contar('reservas');
		this.paso('insertar.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		if (!a && !b) {
			this.cabeza = nuevo;
			this.cola = nuevo;
			this.contar('enlaces', 2);
			this.sueltos = [];
			this.tamano++;
			this.paso('insertar.unico', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		if (a) {
			nuevo.ant = a;
			this.contar('enlaces');
			this.paso('insertar.suAnterior', { valor: nuevo, a }, { nuevo: [nuevo], activo: [`${nuevo.id}.ant`] });
		}
		if (b) {
			nuevo.sig = b;
			this.contar('enlaces');
			this.paso('insertar.suSiguiente', { valor: nuevo, b }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
		}
		if (b) {
			b.ant = nuevo;
			this.contar('enlaces');
			this.paso('insertar.vecinoDerecho', { valor: nuevo, b }, { nuevo: [nuevo], activo: [`${b.id}.ant`] });
		}
		if (a) {
			a.sig = nuevo;
		}
		else {
			this.cabeza = nuevo;
		}
		if (!b) {
			this.cola = nuevo;
		}
		this.contar('enlaces', b ? 1 : 2);
		this.sueltos = [];
		this.tamano++;
		if (a && b) {
			this.paso('insertar.vecinoIzquierdo', { valor: nuevo, a }, { nuevo: [nuevo], activo: [`${a.id}.sig`] });
		}
		else {
			this.paso(a ? 'insertar.nuevaCola' : 'insertar.nuevaCabeza', { valor: nuevo, vecino: a || b }, { nuevo: [nuevo] });
		}
	}

	lleno() {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return true;
		}
		return false;
	}

	/** Llega a una posición desde el extremo más cercano. */
	irA(posicion) {
		const porElFinal = posicion > this.tamano / 2;
		let n = porElFinal ? this.cola : this.cabeza;
		let i = porElFinal ? this.tamano - 1 : 0;
		this.actual = n;
		this.contar('visitas');
		this.paso(porElFinal ? 'posicion.desdeCola' : 'posicion.desdeCabeza', { posicion, tamano: this.tamano }, { activo: [n] }, { respuesta: porElFinal ? 1 : 0 });
		while (i !== posicion) {
			n = porElFinal ? n.ant : n.sig;
			i += porElFinal ? -1 : 1;
			this.actual = n;
			this.contar('visitas');
			this.paso('posicion.avanza', { actual: n, i }, { activo: [n] });
		}
		this.actual = null;
		return n;
	}

	// ---- Buscar y borrar ------------------------------------------------------

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { valor: n, pasos: this.cuenta.comparaciones }, { encontrado: [n] });
		}
		this.actual = null;
	}

	localizar(valor) {
		if (!this.cabeza) {
			this.paso('vacia');
			return null;
		}
		for (let n = this.cabeza; n; n = n.sig) {
			this.actual = n;
			this.contar('comparaciones');
			if (n.v === valor) {
				this.paso('buscar.igual', { valor, actual: n }, { comparando: [n] });
				return n;
			}
			this.paso('buscar.distinto', { valor, actual: n }, { comparando: [n] });
		}
		this.actual = null;
		this.paso('buscar.no', { valor });
		return null;
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		this.actual = null;
		if (n) {
			this.desenganchar(n);
		}
	}

	eliminarInicio() {
		if (!this.cabeza) {
			this.paso('vacia');
			return;
		}
		this.desenganchar(this.cabeza);
	}

	eliminarFinal() {
		if (!this.cola) {
			this.paso('vacia');
			return;
		}
		this.paso('eliminar.finalDirecto', { ultimo: this.cola }, { activo: [this.cola] });
		this.desenganchar(this.cola);
	}

	/** Dos enlaces bastan: los vecinos dejan de apuntar al nodo. */
	desenganchar(n) {
		const { ant: a, sig: b } = n;
		this.paso('eliminar.elegido', { nodo: n }, { borrar: [n] });
		if (!a && !b) {
			this.cabeza = null;
			this.cola = null;
			this.tamano = 0;
			this.paso('eliminar.unico', { nodo: n });
			return;
		}
		this.sueltos = [{ nodo: n, junto: b }];
		if (a) {
			a.sig = b;
		}
		else {
			this.cabeza = b;
		}
		this.contar('enlaces');
		if (a && b) {
			this.paso('eliminar.saltaDerecha', { nodo: n, a, b }, { borrar: [n], activo: [`${a.id}.sig`] });
		}
		if (b) {
			b.ant = a;
		}
		else {
			this.cola = a;
		}
		this.contar('enlaces');
		if (a && b) {
			this.paso('eliminar.saltaIzquierda', { nodo: n, a, b }, { borrar: [n], activo: [`${b.id}.ant`] });
		}
		else {
			this.paso(a ? 'eliminar.nuevaCola' : 'eliminar.nuevaCabeza', { nodo: n, vecino: a || b }, { borrar: [n], activo: [a || b] });
		}
		this.sueltos = [];
		this.tamano--;
		this.paso('eliminar.fin', { nodo: { texto: n.v }, tamano: this.tamano });
	}

	// ---- Recorrer e invertir --------------------------------------------------

	recorrer({ sentido }) {
		const adelante = sentido === 'adelante';
		if (!this.cabeza) {
			this.paso('vacia');
			return;
		}
		const vistos = [];
		for (let n = adelante ? this.cabeza : this.cola; n; n = adelante ? n.sig : n.ant) {
			this.actual = n;
			this.contar('visitas');
			this.paso('recorrer.visita', { actual: n, sentido: adelante ? 'siguiente' : 'anterior' }, { visitado: vistos, activo: [n] });
			vistos.push(n);
		}
		this.actual = null;
		this.paso('recorrer.fin', { valores: vistos.map(n => n.v) }, { visitado: vistos });
	}

	invertir() {
		if (this.tamano < 2) {
			this.paso('invertir.trivial');
			return;
		}
		const orden = this.nodos;
		// Mientras se invierte, la fila se sigue viendo en su orden original.
		this.fila = orden;
		for (const n of orden) {
			[n.sig, n.ant] = [n.ant, n.sig];
			this.contar('enlaces', 2);
			this.paso('invertir.nodo', { nodo: n }, { activo: [n, `${n.id}.sig`, `${n.id}.ant`] });
		}
		[this.cabeza, this.cola] = [this.cola, this.cabeza];
		this.contar('enlaces', 2);
		this.paso('invertir.extremos', { cabeza: this.cabeza, cola: this.cola }, { activo: [this.cabeza, this.cola] });
		this.fila = null;
		this.paso('invertir.fin', { valores: this.nodos.map(n => n.v) });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		const n = this.nodos;
		return n.length === 0 ? 'Lista vacía: cabeza y cola son nulas.' : `Lista de ${n.length}, de cabeza a cola: ${n.map(x => x.v).join(', ')}.`;
	}
}
