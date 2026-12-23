import { Modelo } from '../../../nucleo/modelo.js';

/** Lo que se escribe en un siguiente, en «cabeza» o en «libre» cuando no llevan a ninguna casilla. */
export const NADIE = -1;

/**
 * Dos listas dentro del mismo arreglo: la de los datos, que empieza en «cabeza»,
 * y la de las casillas sin usar, que empieza en «libre». Un enlace es solo el
 * número de otra casilla.
 */
export class ListaCursores extends Modelo {
	crear({ capacidad = 6 } = {}) {
		this.casillas = Array.from({ length: capacidad }, (_, n) => ({ id: `c${n}`, n, v: null, sig: n + 1 < capacidad ? n + 1 : NADIE }));
		this.cabeza = NADIE;
		this.libre = 0;
		this.recoger();
	}

	/** Lo que solo existe mientras dura una operación. */
	recoger() {
		this.actual = null;
		this.anterior = null;
		// La casilla que ha salido de una lista y todavía no ha entrado en la otra.
		this.enMano = null;
	}

	/** Las casillas a las que se llega desde una, saltando de siguiente en siguiente. */
	seguir(desde) {
		const camino = [];
		for (let c = this.casillas[desde]; c && !camino.includes(c); c = this.casillas[c.sig]) {
			camino.push(c);
		}
		return camino;
	}

	get datos() {
		return this.seguir(this.cabeza);
	}

	get libres() {
		return this.seguir(this.libre);
	}

	/** El número de una casilla para una frase, enlazado con su dibujo. */
	numero(c) {
		return c ? { texto: c.n, id: c.id } : NADIE;
	}

	// ---- Tomar y devolver casillas ----------------------------------------------

	agotado(valor) {
		if (this.libre === NADIE) {
			this.paso('lleno', { valor, capacidad: this.casillas.length }, { error: ['libre'] });
			return true;
		}
		return false;
	}

	/** Saca la primera libre y escribe en ella. «hueco» es el puesto que tendrá en la lista. */
	reservar(valor, hueco) {
		const c = this.casillas[this.libre];
		const otra = this.casillas[c.sig];
		this.paso('tomar.primera', { valor, k: this.numero(c), otra: this.numero(otra) }, { activo: ['libre', c] }, otra ? { respuesta: 1 } : {});
		this.libre = c.sig;
		this.enMano = { c, hueco };
		this.contar('enlaces');
		this.paso(otra ? 'tomar.avanza' : 'tomar.ultima', { k: this.numero(c), j: this.numero(otra) }, { nuevo: [c], activo: ['libre'] });
		c.v = valor;
		this.paso('guardar', { valor: c, k: this.numero(c) }, { nuevo: [c] });
		return c;
	}

	/** La devuelve por donde se toman: por el principio, como en una pila. */
	devolver(c) {
		const primera = this.casillas[this.libre];
		c.v = null;
		c.sig = this.libre;
		this.contar('enlaces');
		this.paso(primera ? 'devolver.enlaza' : 'devolver.sola', { k: this.numero(c), j: this.numero(primera) }, { activo: [`${c.id}.sig`] });
		this.libre = c.n;
		this.enMano = null;
		this.contar('enlaces');
		this.paso('devolver.primera', { k: this.numero(c) }, { activo: ['libre', c] }, primera ? { respuesta: 0 } : {});
	}

	// ---- Insertar -------------------------------------------------------------

	insertarInicio({ valor }) {
		if (this.agotado(valor)) {
			return;
		}
		this.engancharDelante(this.reservar(valor, 0));
	}

	insertarFinal({ valor }) {
		if (this.agotado(valor)) {
			return;
		}
		const nueva = this.reservar(valor, this.datos.length);
		if (this.cabeza === NADIE) {
			this.engancharDelante(nueva);
		}
		else {
			this.engancharDetras(nueva, this.irAlUltimo('final.llega'));
		}
	}

	insertarDetras({ valor, de }) {
		if (this.agotado(valor)) {
			return;
		}
		const a = this.localizar(de);
		this.recoger();
		if (a) {
			this.engancharDetras(this.reservar(valor, this.datos.indexOf(a) + 1), a);
		}
	}

	engancharDelante(c) {
		const b = this.casillas[this.cabeza];
		c.sig = this.cabeza;
		this.contar('enlaces');
		this.paso(b ? 'insertar.copiaCabeza' : 'insertar.sinNadie', { valor: c, b, j: this.numero(b) }, { nuevo: [c], activo: [`${c.id}.sig`] });
		this.cabeza = c.n;
		this.enMano = null;
		this.contar('enlaces');
		this.paso(b ? 'insertar.alInicio' : 'insertar.unico', { valor: c, k: this.numero(c) }, { nuevo: [c], activo: ['cabeza'] });
	}

	/** Primero el siguiente de la nueva y después el de «a», que es el que sabe dónde está el resto. */
	engancharDetras(c, a) {
		const b = this.casillas[a.sig];
		const datos = { valor: c, a, b, k: this.numero(c), j: this.numero(b) };
		c.sig = a.sig;
		this.contar('enlaces');
		this.paso(b ? 'insertar.copiaSiguiente' : 'insertar.copiaFin', datos, { nuevo: [c], activo: [`${c.id}.sig`] });
		a.sig = c.n;
		this.enMano = null;
		this.contar('enlaces');
		// Un 3 en la casilla 3 daría dos respuestas iguales, y con dos datos iguales no se sabría de cuál se habla.
		const seDuda = ![c.n, a.v, b ? b.n : NADIE].includes(c.v);
		this.paso(b ? 'insertar.enMedio' : 'insertar.alFinal', datos, { nuevo: [c], activo: [`${a.id}.sig`] }, seDuda ? { respuesta: 0 } : {});
	}

	/** «clave» es la frase que explica para qué se busca el último. */
	irAlUltimo(clave) {
		const { datos } = this;
		const ultimo = datos.at(-1);
		this.contar('saltos', datos.length - 1);
		this.paso(datos.length === 1 ? 'final.unDato' : clave, { ultimo, k: this.numero(ultimo) }, { visitado: datos.slice(0, -1), activo: [ultimo] });
		return ultimo;
	}

	// ---- Buscar y recorrer ------------------------------------------------------

	buscar({ valor }) {
		this.localizar(valor);
		this.recoger();
	}

	/** Deja «actual» en la casilla del valor y «anterior» en la que lleva hasta ella. */
	localizar(valor) {
		if (this.cabeza === NADIE) {
			this.paso('vacia');
			return null;
		}
		this.actual = this.casillas[this.cabeza];
		this.paso('buscar.empieza', { valor, k: this.numero(this.actual) }, { activo: ['cabeza', this.actual] }, this.cabeza === 0 ? {} : { respuesta: 1 });
		for (;;) {
			const { actual } = this;
			const siguiente = this.casillas[actual.sig];
			const datos = { valor, actual, k: this.numero(actual), j: this.numero(siguiente) };
			this.contar('comparaciones');
			if (actual.v === valor) {
				this.paso('buscar.si', { ...datos, veces: this.cuenta.comparaciones }, { encontrado: [actual] });
				return actual;
			}
			this.paso(siguiente ? 'buscar.salta' : 'buscar.no', datos, { comparando: [actual], activo: [`${actual.id}.sig`] });
			if (!siguiente) {
				return null;
			}
			this.contar('saltos');
			this.anterior = actual;
			this.actual = siguiente;
		}
	}

	recorrer() {
		const { datos } = this;
		if (datos.length === 0) {
			this.paso('vacia');
			return;
		}
		const [primera] = this.casillas;
		datos.forEach((c, i) => {
			const siguiente = this.casillas[c.sig];
			const clave = !siguiente ? 'ultima' : i === 0 ? 'empieza' : 'visita';
			// Solo hay duda si en la casilla 0 está otro dato de la lista.
			const seDuda = clave === 'empieza' && datos.includes(primera) && primera.v !== c.v;
			this.actual = c;
			this.contar('visitas');
			this.paso(`recorrer.${clave}`, { actual: c, k: this.numero(c), j: this.numero(siguiente), otro: seDuda ? primera : null }, { visitado: datos.slice(0, i), activo: [c, `${c.id}.sig`] }, seDuda ? { respuesta: 1 } : {});
		});
		this.recoger();
		this.paso('recorrer.fin', { n: datos.length, valores: datos.map(c => c.v), casillas: datos.map(c => c.n) }, { visitado: datos });
	}

	// ---- Quitar ---------------------------------------------------------------

	eliminar({ valor }) {
		const c = this.localizar(valor);
		if (c) {
			this.desenganchar(c);
			this.devolver(c);
		}
		this.recoger();
	}

	/** Lo mismo, pero parándose a mirar qué pasaría si la casilla no volviera a las libres. */
	eliminarSinDevolver({ valor }) {
		const c = this.localizar(valor);
		if (c) {
			this.desenganchar(c);
			this.paso('mal.perdida', { k: this.numero(c) }, { error: [c] });
			this.devolver(c);
		}
		this.recoger();
	}

	/** Quien llevaba hasta «c», sea otra casilla o «cabeza», pasa a llevar a la de detrás. */
	desenganchar(c) {
		const a = this.anterior;
		const b = this.casillas[c.sig];
		this.recoger();
		this.enMano = { c, hueco: this.datos.indexOf(c) };
		if (a) {
			a.sig = c.sig;
		}
		else {
			this.cabeza = c.sig;
		}
		this.contar('enlaces');
		const caso = a ? (b ? 'enMedio' : 'ultimo') : (b ? 'primero' : 'unico');
		// Con un vecino repetido, dos respuestas se leerían igual.
		const seDuda = a && b && b.v !== a.v && b.v !== c.v;
		this.paso(`eliminar.${caso}`, { nodo: c, a, b, k: this.numero(c), j: this.numero(b) }, { borrar: [c], activo: [a ? `${a.id}.sig` : 'cabeza'] }, seDuda ? { respuesta: 1 } : {});
	}

	/** Las dos listas se unen por los extremos: no hace falta devolver las casillas una a una. */
	vaciar() {
		const { datos } = this;
		if (datos.length === 0) {
			this.paso('vacia');
			return;
		}
		const libre = this.casillas[this.libre];
		// Si no queda ninguna libre no hay nada que unir, y sobra buscar el último.
		if (libre) {
			const ultimo = this.irAlUltimo('vaciar.llega');
			ultimo.sig = this.libre;
			this.contar('enlaces');
			this.paso('vaciar.une', { ultimo, j: this.numero(libre) }, { activo: [`${ultimo.id}.sig`] });
		}
		this.libre = this.cabeza;
		this.contar('enlaces');
		this.paso('vaciar.libre', { k: this.numero(datos[0]) }, { activo: ['libre'] });
		this.cabeza = NADIE;
		datos.forEach(c => { c.v = null; });
		this.contar('enlaces');
		this.paso('vaciar.fin', {}, { activo: ['cabeza'] });
	}

	describir() {
		const { datos, libres } = this;
		const sitio = libres.length === 0 ? 'No quedan casillas libres.' : `Casillas libres, por orden de uso: ${libres.map(c => c.n).join(', ')}.`;
		if (datos.length === 0) {
			return `Lista vacía. ${sitio}`;
		}
		return `Lista de ${datos.length}: ${datos.map(c => `${c.v ?? 'nada'} (casilla ${c.n})`).join(', ')}. ${sitio}`;
	}
}
