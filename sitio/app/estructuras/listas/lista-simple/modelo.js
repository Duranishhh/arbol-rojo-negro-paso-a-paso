import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 10;

/**
 * Lista a la que solo se entra por la cabeza. Las otras dos variantes heredan
 * de ella y cambian únicamente lo que en ellas es distinto.
 */
export class ListaSimple extends Modelo {
	crear() {
		this.cabeza = null;
		this.tamano = 0;
		this.recoger();
	}

	/** Lo que solo existe mientras dura una operación. */
	recoger() {
		this.anterior = null;
		this.actual = null;
		this.siguiente = null;
		// Un nodo fuera de la fila: el que va a entrar o el que acaba de salir.
		this.suelto = null;
		// Los nodos en el orden en que se dibujan mientras hay enlaces a medio cambiar.
		this.fila = null;
		this.verPosiciones = false;
	}

	/** Pasos que una variante cuenta con otras palabras. */
	get aSuManera() {
		return {};
	}

	paso(clave, ...resto) {
		super.paso(this.aSuManera[clave] || clave, ...resto);
	}

	get primero() {
		return this.cabeza;
	}

	/** Quién va antes del primero: nadie, salvo que haya un centinela. */
	get antesDelPrimero() {
		return null;
	}

	/** Lo que lleva al hueco que hay detrás de «a»: su enlace o, si no hay nadie antes, la cabeza. */
	quienLleva(a) {
		return a ? `${a.id}.sig` : 'puntero:cabeza';
	}

	/** Con valores repetidos, dos opciones se leerían igual: entonces no se pregunta. */
	siSeDistinguen(respuesta, ...nodos) {
		const valores = nodos.filter(Boolean).map(n => n.v);
		return new Set(valores).size === valores.length ? { respuesta } : {};
	}

	/** Los nodos a los que se llega de verdad siguiendo los enlaces. */
	get nodos() {
		const lista = [];
		for (let n = this.primero; n && !lista.includes(n); n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	// ---- Insertar -------------------------------------------------------------

	insertarInicio({ valor }) {
		if (this.lleno()) {
			return;
		}
		const nuevo = this.reservar(valor, this.primero);
		this.enganchar(nuevo, this.antesDelPrimero);
		this.recoger();
	}

	insertarFinal({ valor }) {
		if (this.lleno()) {
			return;
		}
		const nuevo = this.reservar(valor, null);
		this.enganchar(nuevo, this.cabeza ? this.buscarUltimo(nuevo) : null);
		this.recoger();
	}

	insertarEn({ valor, posicion }) {
		if (this.lleno()) {
			return;
		}
		if (posicion > this.tamano) {
			this.paso('posicion.fuera', { posicion, tamano: this.tamano });
			return;
		}
		this.verPosiciones = true;
		const nuevo = this.reservar(valor, this.nodos[posicion] || null);
		this.enganchar(nuevo, this.antesDe(posicion, nuevo));
		this.recoger();
	}

	lleno() {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return true;
		}
		return false;
	}

	/** El nodo nuevo espera encima del hueco que hay delante de «junto». */
	reservar(valor, junto) {
		const nuevo = { id: this.id(), v: valor, sig: null };
		this.suelto = { nodo: nuevo, junto };
		this.contar('reservas');
		this.paso('insertar.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		return nuevo;
	}

	/**
	 * Mete el nodo detrás de «a», o el primero si no hay «a». El orden importa:
	 * antes el enlace del nuevo, y solo después el que llevaba al resto.
	 */
	enganchar(nuevo, a) {
		const b = a ? a.sig : this.cabeza;
		const datos = { valor: nuevo, a, b };
		if (b) {
			nuevo.sig = b;
			this.contar('enlaces');
			this.paso(a ? 'insertar.suSiguiente' : 'insertar.miraAlPrimero', datos, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] }, this.siSeDistinguen(a ? 1 : 0, a, nuevo));
		}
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
		this.paso(`insertar.${caso}`, datos, { nuevo: [nuevo], activo: [this.quienLleva(a)] });
	}

	// ---- Llegar a un sitio ----------------------------------------------------

	/** Sin más ayuda que la cabeza, al último se llega recorriéndolos todos. */
	buscarUltimo(nuevo) {
		this.actual = this.cabeza;
		this.contar('visitas');
		this.paso('final.busca', { valor: nuevo, actual: this.actual }, { activo: [this.actual] }, this.actual.sig ? { respuesta: 1 } : {});
		while (this.actual.sig) {
			const antes = this.actual;
			this.actual = antes.sig;
			this.contar('visitas');
			this.paso('final.avanza', { antes, actual: this.actual }, { activo: [this.actual] });
		}
		this.paso('final.esUltimo', { valor: nuevo, actual: this.actual }, { encontrado: [this.actual] });
		return this.actual;
	}

	/** El nodo que va justo antes de una posición, o nadie si es la primera. */
	antesDe(posicion, nuevo) {
		if (posicion === 0 && !this.antesDelPrimero) {
			return null;
		}
		// Un centinela va antes de la posición 0.
		let i = this.antesDelPrimero ? -1 : 0;
		const previa = posicion - 1;
		this.anterior = this.cabeza;
		this.contar('visitas');
		this.paso(i < previa ? 'posicion.busca' : 'posicion.yaEsta', { valor: nuevo, posicion, previa, actual: this.anterior }, { activo: [this.anterior] }, posicion < this.tamano ? { respuesta: 0 } : {});
		while (i < previa) {
			this.anterior = this.anterior.sig;
			i++;
			this.contar('visitas');
			this.paso(i < previa ? 'posicion.avanza' : 'posicion.llega', { valor: nuevo, actual: this.anterior, i, previa }, { activo: [this.anterior] });
		}
		return this.anterior;
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		if (this.vacia()) {
			return;
		}
		this.localizar(valor, 'buscar.si');
		this.recoger();
	}

	/** Compara uno a uno. Al eliminar, «anterior» va siempre un nodo por detrás. */
	localizar(valor, claveSi, conAnterior = false) {
		let ultimo = null;
		for (this.actual = this.primero; this.actual; this.actual = this.actual.sig) {
			const { actual } = this;
			this.contar('comparaciones');
			if (actual.v === valor) {
				this.paso(claveSi, { valor, actual, pasos: this.cuenta.comparaciones }, { encontrado: [actual] });
				return actual;
			}
			this.paso('buscar.distinto', { valor, actual }, { comparando: [actual] });
			ultimo = actual;
			this.anterior = conAnterior ? actual : null;
		}
		this.paso('buscar.no', { valor, ultimo });
		return null;
	}

	vacia() {
		if (!this.primero) {
			this.paso('vacia');
			return true;
		}
		return false;
	}

	// ---- Quitar ---------------------------------------------------------------

	eliminar({ valor }) {
		if (this.vacia()) {
			return;
		}
		this.anterior = this.antesDelPrimero;
		this.actual = this.primero;
		this.paso('eliminar.dosPunteros', { valor, actual: this.actual });
		const n = this.localizar(valor, 'eliminar.encuentra', true);
		if (n) {
			this.quitar(n, this.anterior);
		}
		this.recoger();
	}

	eliminarInicio() {
		if (this.vacia()) {
			return;
		}
		this.paso('quitar.primero', { nodo: this.primero }, { borrar: [this.primero] });
		this.quitar(this.primero, this.antesDelPrimero);
		this.recoger();
	}

	eliminarFinal() {
		if (this.vacia()) {
			return;
		}
		if (this.primero.sig || this.antesDelPrimero) {
			this.buscarPenultimo();
		}
		else {
			this.actual = this.primero;
			this.paso('quitar.solo', { nodo: this.actual }, { borrar: [this.actual] });
		}
		this.quitar(this.actual, this.anterior);
		this.recoger();
	}

	/** Deja «actual» en el último y «anterior» en el que va antes. */
	buscarPenultimo() {
		this.anterior = this.antesDelPrimero;
		this.actual = this.primero;
		this.contar('visitas');
		this.paso('ultimo.busca', { actual: this.actual }, { activo: [this.actual] });
		while (this.actual.sig) {
			this.anterior = this.actual;
			this.actual = this.actual.sig;
			this.contar('visitas');
			this.paso('ultimo.avanza', { antes: this.anterior, actual: this.actual }, { activo: [this.actual] });
		}
		this.paso('ultimo.halla', { actual: this.actual, anterior: this.anterior }, { borrar: [this.actual], activo: [this.anterior] });
	}

	quitar(n, a) {
		this.saltar(n, a);
		this.recoger();
		this.paso('eliminar.fin', { nodo: { texto: n.v }, tamano: this.tamano });
	}

	/** Quien señalaba a «n», sea un nodo o la cabeza, pasa a señalar al siguiente. */
	saltar(n, a) {
		const b = n.sig;
		this.suelto = { nodo: n, junto: b };
		if (a) {
			a.sig = b;
		}
		else {
			this.cabeza = b;
		}
		this.tamano--;
		this.contar('enlaces');
		const caso = a ? (b ? 'salta' : 'ultimo') : (b ? 'primero' : 'unico');
		this.paso(`eliminar.${caso}`, { nodo: n, a, b }, { borrar: [n], activo: [this.quienLleva(a)] }, b ? this.siSeDistinguen(1, a, n, b) : {});
	}

	vaciar() {
		if (this.vacia()) {
			return;
		}
		this.soltarTodo();
		this.tamano = 0;
		this.paso('vaciar');
	}

	soltarTodo() {
		this.cabeza = null;
	}

	// ---- Invertir -------------------------------------------------------------

	/** Gira los enlaces uno a uno. «siguiente» recuerda el camino que se va a cortar. */
	invertir() {
		if (this.tamano < 2) {
			this.paso('invertir.trivial');
			return;
		}
		this.fila = this.nodos;
		this.actual = this.primero;
		this.paso('invertir.empieza', { actual: this.actual }, { activo: [this.actual] });
		this.siguiente = this.actual.sig;
		this.paso('invertir.guarda', { actual: this.actual, siguiente: this.siguiente }, { activo: [this.actual] }, { respuesta: 1 });
		this.girar('invertir.giraPrimero');
		while (this.siguiente) {
			this.anterior = this.actual;
			this.actual = this.siguiente;
			this.siguiente = this.actual.sig;
			this.paso(this.siguiente ? 'invertir.avanza' : 'invertir.avanzaUltimo', { anterior: this.anterior, actual: this.actual, siguiente: this.siguiente }, { activo: [this.actual] });
			// Se pregunta una sola vez: los demás giros son iguales.
			const preguntar = this.siguiente && this.anterior === this.fila[0];
			this.girar('invertir.gira', preguntar ? this.siSeDistinguen(0, this.anterior, this.siguiente) : {});
		}
		this.estrenarPrimero(this.actual);
		this.recoger();
		this.paso('invertir.fin', { valores: this.nodos.map(n => n.v) });
	}

	girar(clave, extra) {
		const { actual, anterior, siguiente } = this;
		actual.sig = anterior;
		this.contar('enlaces');
		this.paso(clave, { actual, anterior, siguiente }, { activo: [actual, `${actual.id}.sig`] }, extra);
	}

	estrenarPrimero(primero) {
		this.cabeza = primero;
		this.contar('enlaces');
		this.paso('invertir.cabeza', { primero }, { activo: ['puntero:cabeza'] });
	}

	describir() {
		return this.tamano === 0 ? 'Lista vacía: la cabeza es nula.' : `Lista de ${this.tamano}, desde la cabeza: ${this.nodos.map(n => n.v).join(', ')}.`;
	}
}

// ---- Solo con cabeza --------------------------------------------------------------

export class ListaCabeza extends ListaSimple {
	/** Los dos enlaces de siempre en el orden contrario, para ver qué se pierde. */
	insertarMal({ valor, posicion }) {
		if (this.lleno()) {
			return;
		}
		const perdidos = this.nodos.slice(posicion);
		if (perdidos.length === 0) {
			this.paso('mal.nada', { posicion });
			return;
		}
		this.verPosiciones = true;
		this.fila = this.nodos;
		const nuevo = this.reservar(valor, perdidos[0]);
		const a = this.antesDe(posicion, nuevo);
		this.engancharMal(nuevo, a, perdidos);
		// De un destrozo así no se vuelve: aquí se deshace para poder seguir usando la lista.
		this.senalarDesde(a, perdidos[0]);
		this.recoger();
		this.paso('mal.deshace', { valor: { texto: nuevo.v } });
	}

	engancharMal(nuevo, a, perdidos) {
		const datos = { valor: nuevo, a, b: perdidos[0] };
		this.senalarDesde(a, nuevo);
		this.contar('enlaces');
		this.paso(a ? 'mal.enlace' : 'mal.cabeza', datos, { nuevo: [nuevo], error: perdidos, activo: [this.quienLleva(a)] }, { respuesta: 2 });
		nuevo.sig = a ? a.sig : this.cabeza;
		this.contar('enlaces');
		this.paso(a ? 'mal.copiaEnlace' : 'mal.copiaCabeza', datos, { nuevo: [nuevo], error: perdidos, activo: [`${nuevo.id}.sig`] });
		this.paso('mal.perdidos', { valor: nuevo, perdidos: perdidos.map(n => n.v) }, { error: perdidos });
	}

	senalarDesde(a, n) {
		if (a) {
			a.sig = n;
		}
		else {
			this.cabeza = n;
		}
	}
}

// ---- Con cabeza y cola --------------------------------------------------------------

export class ListaCola extends ListaSimple {
	crear() {
		super.crear();
		this.cola = null;
	}

	get aSuManera() {
		return { 'vaciar': 'cola.vaciar', 'ultimo.busca': 'cola.ultimo' };
	}

	/** Añadir al final ya no obliga a recorrer nada. */
	buscarUltimo(nuevo) {
		this.paso('cola.directo', { valor: nuevo, ultimo: this.cola }, { activo: [this.cola] });
		return this.cola;
	}

	antesDe(posicion, nuevo) {
		return posicion > 0 && posicion === this.tamano ? this.buscarUltimo(nuevo) : super.antesDe(posicion, nuevo);
	}

	enganchar(nuevo, a) {
		super.enganchar(nuevo, a);
		if (a === this.cola) {
			this.moverCola(nuevo, a ? 'cola.avanza' : 'cola.tambien', { valor: nuevo, a }, { nuevo: [nuevo] }, { respuesta: a ? 0 : 1 });
		}
	}

	/** La cola dice quién es el último, pero no quién va antes. */
	buscarPenultimo() {
		this.paso('cola.noBasta', { ultimo: this.cola }, { activo: [this.cola] }, { respuesta: 1 });
		super.buscarPenultimo();
	}

	saltar(n, a) {
		super.saltar(n, a);
		if (n === this.cola) {
			this.moverCola(a, a ? 'cola.retrocede' : 'cola.nula', { nodo: n, a }, { borrar: [n] });
		}
	}

	/** Antes de mover la cabeza, que todavía sabe quién era el primero. */
	estrenarPrimero(primero) {
		this.moverCola(this.cabeza, 'cola.invierte', { ultimo: this.cabeza });
		super.estrenarPrimero(primero);
	}

	moverCola(destino, clave, datos, marcas, extra) {
		this.cola = destino;
		this.contar('enlaces');
		this.paso(clave, datos, { ...marcas, activo: ['puntero:cola'] }, extra);
	}

	soltarTodo() {
		super.soltarTodo();
		this.cola = null;
	}

	describir() {
		return this.tamano === 0 ? 'Lista vacía: cabeza y cola son nulas.' : `Lista de ${this.tamano}, de cabeza a cola: ${this.nodos.map(n => n.v).join(', ')}.`;
	}
}

// ---- Con centinela ----------------------------------------------------------------

const CON_CENTINELA = {
	'vacia': 'centinela.vacia', 'vaciar': 'centinela.vaciar', 'final.busca': 'centinela.final', 'posicion.busca': 'centinela.posicion', 'posicion.yaEsta': 'centinela.yaEsta',
	'eliminar.dosPunteros': 'centinela.dosPunteros', 'quitar.primero': 'centinela.primero', 'ultimo.busca': 'centinela.ultimo'
};

/**
 * Un nodo de más, sin dato, va siempre delante. Así todos los demás tienen a
 * alguien antes, y enganchar y saltar se quedan sin casos especiales.
 */
export class ListaCentinela extends ListaSimple {
	crear() {
		super.crear();
		// «v» es solo cómo se le nombra en las frases: no guarda ningún dato.
		this.centinela = { id: this.id('c'), v: 'el centinela', sig: null };
		this.cabeza = this.centinela;
	}

	get primero() {
		return this.centinela.sig;
	}

	get antesDelPrimero() {
		return this.centinela;
	}

	get aSuManera() {
		return CON_CENTINELA;
	}

	/** Siempre los mismos dos enlaces, esté donde esté el hueco. */
	enganchar(nuevo, a) {
		const datos = { valor: nuevo, a, b: a.sig };
		nuevo.sig = a.sig;
		this.contar('enlaces');
		this.paso(a.sig ? 'centinela.copia' : 'centinela.copiaNulo', datos, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
		a.sig = nuevo;
		this.contar('enlaces');
		this.suelto = null;
		this.tamano++;
		this.paso('centinela.engancha', datos, { nuevo: [nuevo], activo: [`${a.id}.sig`] }, this.siVaElPrimero(a, 0));
	}

	saltar(n, a) {
		const b = n.sig;
		this.suelto = { nodo: n, junto: b };
		a.sig = b;
		this.contar('enlaces');
		this.tamano--;
		this.paso(b ? 'centinela.salta' : 'centinela.saltaNulo', { nodo: n, a, b }, { borrar: [n], activo: [`${a.id}.sig`] }, this.siVaElPrimero(a, 1));
	}

	/** Solo se pregunta donde las otras variantes tienen un caso especial. */
	siVaElPrimero(a, respuesta) {
		return a === this.centinela ? { respuesta } : {};
	}

	estrenarPrimero(primero) {
		this.centinela.sig = primero;
		this.contar('enlaces');
		this.anterior = null;
		this.actual = null;
		this.paso('centinela.invierte', { primero }, { activo: [`${this.centinela.id}.sig`] });
	}

	soltarTodo() {
		this.centinela.sig = null;
	}

	describir() {
		return this.tamano === 0 ? 'Lista vacía: solo está el centinela.' : `Lista de ${this.tamano}, detrás del centinela: ${this.nodos.map(n => n.v).join(', ')}.`;
	}
}
