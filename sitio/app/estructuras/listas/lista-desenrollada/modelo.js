import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 16;

/**
 * Lista enlazada en la que cada nodo guarda varios valores en un arreglo pequeño.
 * Todos los nodos, salvo el último, están al menos medio llenos.
 */
export class ListaDesenrollada extends Modelo {
	crear({ capacidad = 4 }) {
		this.capacidad = capacidad;
		this.minimo = Math.ceil(capacidad / 2);
		this.cabeza = null;
		this.tamano = 0;
		this.recoger();
	}

	/** Lo que solo existe mientras dura una operación. */
	recoger() {
		// Solo al eliminar se recuerda el nodo de antes: si el último se vacía, hay que cambiar su enlace.
		this.conAnterior = false;
		this.anterior = null;
		this.actual = null;
		// Los valores que aún hay que dejar atrás para llegar a la posición buscada.
		this.quedan = null;
		// El valor que va a entrar y todavía no tiene casilla.
		this.espera = null;
		// Un nodo que está en el dibujo pero no en la lista: aún no ha entrado o ya ha salido.
		this.suelto = null;
	}

	/** Los nodos a los que se llega siguiendo los enlaces. */
	get nodos() {
		const lista = [];
		for (let n = this.cabeza; n; n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	/** Los nodos en el orden en que se ven. El suelto va justo detrás del nodo actual. */
	get visibles() {
		const lista = this.nodos;
		if (this.suelto && !lista.includes(this.suelto)) {
			lista.splice(lista.indexOf(this.suelto.junto) + 1, 0, this.suelto);
		}
		return lista;
	}

	valoresDe(nodo) {
		return nodo.casillas.filter(Boolean);
	}

	valores() {
		return this.nodos.flatMap(n => this.valoresDe(n)).map(d => d.v);
	}

	/** Un nodo se nombra por el primero de sus valores. */
	nombre(nodo) {
		return nodo.casillas[0];
	}

	nuevoNodo() {
		this.contar('reservas');
		return { id: this.id(), casillas: Array(this.capacidad).fill(null), cuantos: 0, sig: null };
	}

	// ---- Cargar varios de golpe -------------------------------------------------

	/** Llena cada nodo antes de empezar el siguiente, como al leer los datos de un fichero. */
	cargar({ valores }) {
		if (this.cabeza) {
			this.soltarTodo();
			this.paso('cargar.descarta');
		}
		let ultimo = null;
		for (let i = 0; i < valores.length; i += this.capacidad) {
			ultimo = this.cargarNodo(valores.slice(i, i + this.capacidad), ultimo);
		}
		const nodos = this.nodos.length;
		this.paso('cargar.fin', { n: this.tamano, nodos });
	}

	cargarNodo(valores, ultimo) {
		const nodo = this.nuevoNodo();
		valores.forEach((v, i) => { nodo.casillas[i] = this.dato(v); });
		nodo.cuantos = valores.length;
		this.tamano += valores.length;
		this.contar('enlaces');
		if (ultimo) {
			ultimo.sig = nodo;
		}
		else {
			this.cabeza = nodo;
		}
		this.paso(ultimo ? 'cargar.otro' : 'cargar.primero', { valores }, { nuevo: [nodo] });
		return nodo;
	}

	// ---- Llegar a una posición ----------------------------------------------------

	/** Deja «actual» en el nodo que contiene la posición. De cada nodo solo se mira su cuenta. */
	irA(posicion) {
		let preguntar = true;
		while (this.quedan >= this.actual.cuantos && this.actual.sig) {
			const datos = { a: this.nombre(this.actual), n: this.actual.cuantos, antes: this.quedan, posicion };
			this.quedan -= this.actual.cuantos;
			this.avanzar();
			this.paso('ir.salta', { ...datos, quedan: this.quedan }, { activo: [this.actual] }, preguntar ? { respuesta: 1 } : {});
			preguntar = false;
		}
	}

	entrar(clave, datos, posicion = null) {
		this.actual = this.cabeza;
		this.quedan = posicion;
		this.paso(clave, { ...datos, posicion }, { activo: [this.actual] });
	}

	avanzar() {
		if (this.conAnterior) {
			this.anterior = this.actual;
		}
		this.actual = this.actual.sig;
		this.contar('saltos');
	}

	leer({ posicion }) {
		if (this.vacia() || this.fuera(posicion, this.tamano - 1)) {
			return;
		}
		this.entrar('leer.empieza', {}, posicion);
		this.irA(posicion);
		const valor = this.actual.casillas[this.quedan];
		this.paso('leer.llega', { n: this.actual.cuantos, quedan: this.quedan, posicion, valor }, { encontrado: [valor] });
		this.paso('leer.fin', { saltos: this.cuenta.saltos || 0, posicion }, { encontrado: [valor] });
		this.recoger();
	}

	// ---- Insertar -------------------------------------------------------------------

	insertarFinal({ valor }) {
		if (this.llena()) {
			return;
		}
		this.espera = this.dato(valor);
		if (!this.cabeza) {
			this.estrenar();
			return;
		}
		this.entrar('final.empieza', { valor: this.espera });
		while (this.actual.sig) {
			const a = this.nombre(this.actual);
			this.avanzar();
			this.paso('final.salta', { a }, { activo: [this.actual] });
		}
		this.paso('final.llega', { valor: this.espera }, { activo: [this.actual] });
		this.colocar(this.actual.cuantos, this.tamano);
	}

	insertarEn({ valor, posicion }) {
		if (this.llena() || this.fuera(posicion, this.tamano)) {
			return;
		}
		this.espera = this.dato(valor);
		if (!this.cabeza) {
			this.estrenar();
			return;
		}
		this.entrar('insertar.empieza', { valor: this.espera }, posicion);
		this.irA(posicion);
		const alUltimo = this.quedan === this.actual.cuantos;
		this.paso(alUltimo ? 'insertar.llegaAlUltimo' : 'insertar.llega', { valor: this.espera, n: this.actual.cuantos, quedan: this.quedan }, { activo: [this.actual] });
		this.colocar(this.quedan, posicion);
	}

	/** El primer valor de todos necesita también el primer nodo. */
	estrenar() {
		this.cabeza = this.nuevoNodo();
		this.actual = this.cabeza;
		this.contar('enlaces');
		this.paso('insertar.primerNodo', { valor: this.espera }, { nuevo: [this.cabeza] });
		this.meter(0, 0);
	}

	/** Mete el valor que espera en el sitio «dentro» del nodo actual, partiéndolo si no cabe. */
	colocar(dentro, posicion) {
		this.meter(this.actual.cuantos === this.capacidad ? this.partir(dentro) : dentro, posicion);
	}

	meter(dentro, posicion) {
		const { actual, espera } = this;
		const movidos = actual.casillas.slice(dentro, actual.cuantos);
		if (movidos.length > 0) {
			for (let i = actual.cuantos; i > dentro; i--) {
				actual.casillas[i] = actual.casillas[i - 1];
			}
			actual.casillas[dentro] = null;
			this.contar('movimientos', movidos.length);
			this.paso('insertar.hueco', { valor: espera, movidos, k: movidos.length }, { activo: movidos });
		}
		actual.casillas[dentro] = espera;
		actual.cuantos++;
		this.tamano++;
		this.espera = null;
		this.quedan = null;
		this.paso('insertar.entra', { valor: espera, posicion, n: actual.cuantos }, { nuevo: [espera] });
		this.recoger();
	}

	/** Reparte el nodo actual en dos y deja «actual» en el que recibirá el valor. Devuelve su sitio en él. */
	partir(dentro) {
		const viejo = this.actual;
		const nuevo = this.engancharNodo(viejo, dentro);
		// Con capacidad impar, el que va a recibir el valor se queda con uno menos: así acaban iguales.
		const seQueda = dentro < this.minimo ? Math.floor(this.capacidad / 2) : this.minimo;
		const pasan = viejo.casillas.splice(seQueda, this.capacidad, ...Array(this.capacidad - seQueda).fill(null));
		pasan.forEach((d, i) => { nuevo.casillas[i] = d; });
		viejo.cuantos = seQueda;
		nuevo.cuantos = pasan.length;
		this.contar('movimientos', pasan.length);
		this.paso('partir.reparte', { pasan, k: pasan.length, a: this.nombre(viejo), n: seQueda }, { activo: pasan });

		const alNuevo = dentro >= this.minimo;
		this.actual = alNuevo ? nuevo : viejo;
		this.quedan = null;
		// Justo en la frontera valdrían los dos nodos: ahí no se pregunta.
		const extra = dentro === seQueda ? {} : { respuesta: alNuevo ? 1 : 0 };
		this.paso(alNuevo ? 'partir.alNuevo' : 'partir.alPrimero', { valor: this.espera, a: this.nombre(viejo), dentro, n: seQueda }, { activo: [this.actual] }, extra);
		return alNuevo ? dentro - seQueda : dentro;
	}

	/** Un nodo vacío detrás de «viejo»: primero el enlace del nuevo, después el que lleva hasta él. */
	engancharNodo(viejo, dentro) {
		const nuevo = this.nuevoNodo();
		nuevo.junto = viejo;
		this.suelto = nuevo;
		this.contar('divisiones');
		// Al final de la lista también valdría abrir un nodo solo para el valor: ahí no se pregunta.
		const extra = !viejo.sig && dentro === viejo.cuantos ? {} : { respuesta: 2 };
		this.paso('partir.reserva', { valor: this.espera, n: viejo.cuantos }, { nuevo: [nuevo], activo: [viejo] }, extra);
		if (viejo.sig) {
			nuevo.sig = viejo.sig;
			this.contar('enlaces');
			this.paso('partir.mira', { b: this.nombre(viejo.sig), a: this.nombre(viejo) }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
		}
		viejo.sig = nuevo;
		delete nuevo.junto;
		this.suelto = null;
		this.contar('enlaces');
		this.paso('partir.engancha', { a: this.nombre(viejo) }, { nuevo: [nuevo], activo: [`${viejo.id}.sig`] });
		return nuevo;
	}

	// ---- Eliminar --------------------------------------------------------------------

	eliminar({ posicion }) {
		if (this.vacia() || this.fuera(posicion, this.tamano - 1)) {
			return;
		}
		this.conAnterior = true;
		this.entrar('eliminar.empieza', {}, posicion);
		this.irA(posicion);
		const valor = this.actual.casillas[this.quedan];
		this.paso('eliminar.llega', { n: this.actual.cuantos, quedan: this.quedan, posicion, valor }, { borrar: [valor] });
		this.sacar(this.quedan);
		this.completar();
		this.recoger();
	}

	sacar(dentro) {
		const { actual } = this;
		const valor = { texto: actual.casillas[dentro].v };
		actual.casillas[dentro] = null;
		actual.cuantos--;
		this.tamano--;
		this.quedan = null;
		this.paso('eliminar.sale', { valor, n: actual.cuantos }, { activo: [actual] });
		const movidos = this.juntar(actual);
		if (movidos.length > 0) {
			this.paso('eliminar.corre', { movidos, k: movidos.length }, { activo: movidos });
		}
	}

	/** Tapa el hueco de un nodo. Devuelve los valores que han dado un paso a la izquierda. */
	juntar(nodo) {
		const hueco = nodo.casillas.indexOf(null);
		const movidos = nodo.casillas.slice(hueco).filter(Boolean);
		nodo.casillas = [...this.valoresDe(nodo), ...Array(this.capacidad - nodo.cuantos).fill(null)];
		this.contar('movimientos', movidos.length);
		return movidos;
	}

	/** Si el nodo actual se ha quedado por debajo de la mitad, lo arregla con el de detrás. */
	completar() {
		const { actual, minimo, capacidad } = this;
		const n = actual.cuantos;
		if (n >= minimo) {
			this.paso('eliminar.basta', { n, capacidad }, { encontrado: [actual] });
		}
		else if (actual.sig) {
			this.paso('eliminar.corto', { n, minimo }, { error: [actual] });
			this.pedirAlSiguiente();
		}
		else if (n > 0) {
			this.paso('eliminar.ultimoCorto', { n, capacidad }, { activo: [actual] });
		}
		else {
			this.quitarUltimo();
		}
	}

	pedirAlSiguiente() {
		const { actual, minimo } = this;
		const { sig } = actual;
		const datos = { n: actual.cuantos, m: sig.cuantos, minimo };
		if (sig.cuantos > minimo) {
			this.tomarPrestado(sig, datos);
		}
		else {
			this.unir(sig, datos);
		}
	}

	tomarPrestado(sig, datos) {
		const { actual } = this;
		const valor = sig.casillas[0];
		sig.casillas[0] = null;
		sig.cuantos--;
		actual.casillas[actual.cuantos++] = valor;
		this.contar('movimientos');
		this.paso('prestar.toma', { ...datos, valor }, { activo: [valor] }, { respuesta: 0 });
		const movidos = this.juntar(sig);
		this.paso('prestar.corre', { movidos, k: movidos.length }, { activo: movidos });
	}

	unir(sig, datos) {
		const { actual } = this;
		const pasan = this.valoresDe(sig);
		pasan.forEach(d => { actual.casillas[actual.cuantos++] = d; });
		sig.casillas.fill(null);
		sig.cuantos = 0;
		this.contar('movimientos', pasan.length);
		this.contar('fusiones');
		this.paso('unir.pasan', { ...datos, pasan, k: pasan.length }, { activo: pasan }, { respuesta: 1 });

		sig.junto = actual;
		this.suelto = sig;
		actual.sig = sig.sig;
		this.contar('enlaces');
		this.paso(actual.sig ? 'unir.salta' : 'unir.saltaNulo', { c: actual.sig && this.nombre(actual.sig) }, { borrar: [sig], activo: [`${actual.id}.sig`] });
		this.liberar();
	}

	/** El último nodo se ha quedado sin nada. Quien lo señalaba pasa a ser nulo. */
	quitarUltimo() {
		const { actual, anterior } = this;
		actual.junto = anterior;
		this.suelto = actual;
		if (anterior) {
			anterior.sig = null;
		}
		else {
			this.cabeza = null;
		}
		this.contar('enlaces');
		this.paso(anterior ? 'vacio.ultimo' : 'vacio.unico', {}, { borrar: [actual], activo: [anterior ? `${anterior.id}.sig` : 'puntero:cabeza'] });
		this.liberar();
	}

	liberar() {
		this.recoger();
		this.paso('liberar', { nodos: this.nodos.length });
	}

	// ---- Lo demás --------------------------------------------------------------------

	vaciar() {
		if (this.vacia()) {
			return;
		}
		this.soltarTodo();
		this.paso('vaciar');
	}

	soltarTodo() {
		this.cabeza = null;
		this.tamano = 0;
	}

	vacia() {
		if (!this.cabeza) {
			this.paso('vacia');
			return true;
		}
		return false;
	}

	llena() {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return true;
		}
		return false;
	}

	fuera(posicion, ultima) {
		if (posicion > ultima) {
			this.paso('posicion.fuera', { posicion, tamano: this.tamano });
			return true;
		}
		return false;
	}

	describir() {
		const { nodos, tamano } = this;
		if (nodos.length === 0) {
			return 'Lista vacía: la cabeza es nula.';
		}
		const grupos = nodos.map(n => this.valoresDe(n).map(d => d.v).join(', ') || 'ninguno');
		return `Lista de ${tamano} ${tamano === 1 ? 'valor' : 'valores'}. Nodo a nodo: ${grupos.join('; ')}.`;
	}
}
