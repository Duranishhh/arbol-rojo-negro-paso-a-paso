import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 8;
export const BITS = 4;

/** Orden en que se van ocupando las direcciones: salteado, como en una memoria de verdad. */
const REPARTO = [5, 12, 1, 10, 14, 3, 7, 9, 2, 13, 6, 11, 4, 8, 15];

export const enBinario = n => n.toString(2).padStart(BITS, '0');

/**
 * Lista enlazada con O exclusivo. Los nodos viven en «memoria», en la posición
 * que indica su dirección, y no se enlazan como objetos: todo son números.
 * La dirección 0 no es de nadie.
 */
export class ListaXor extends Modelo {
	crear() {
		this.memoria = Array(2 ** BITS).fill(null);
		this.libres = [...REPARTO];
		this.cabeza = 0;
		this.cola = 0;
		this.tamano = 0;
		this.despejar();
	}

	/** Olvida lo que solo hace falta mientras dura una operación. */
	despejar() {
		this.anterior = 0;
		this.actual = 0;
		this.calculo = null;
		this.salto = null;
		this.parejas = null;
		// Orden en que se dibujan los nodos mientras la lista está a medio cambiar.
		this.fila = null;
		this.fuera = null;
	}

	/** Nodos que se visitan saliendo de una dirección, con el mismo cálculo que usa el alumno. */
	desde(direccion) {
		const vistos = [];
		let anterior = 0;
		let actual = direccion;
		while (this.memoria[actual] && vistos.length < this.memoria.length) {
			const nodo = this.memoria[actual];
			vistos.push(nodo);
			[anterior, actual] = [actual, anterior ^ nodo.campo];
		}
		return vistos;
	}

	get nodos() {
		return this.desde(this.cabeza);
	}

	vacia() {
		if (this.tamano === 0) {
			this.paso('vacia');
			return true;
		}
		return false;
	}

	/** Deja a la vista la cuenta y devuelve su resultado. */
	combinar(operandos, que) {
		const n = operandos.reduce((total, o) => total ^ o.n, 0);
		this.calculo = { operandos, resultado: { que, n } };
		this.contar('calculos');
		return n;
	}

	// ---- Insertar -------------------------------------------------------------

	insertarInicio({ valor }) {
		this.insertarExtremo(valor, true);
	}

	insertarFinal({ valor }) {
		this.insertarExtremo(valor, false);
	}

	insertarExtremo(valor, alInicio) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const vecino = this.memoria[alInicio ? this.cabeza : this.cola];
		const nuevo = this.reservar(valor, alInicio);
		if (vecino) {
			this.enlazarExtremo(nuevo, vecino, alInicio);
		}
		else {
			this.cabeza = nuevo.dir;
			this.cola = nuevo.dir;
			this.fuera = null;
			this.paso('insertar.unico', { valor: nuevo }, { nuevo: [nuevo] });
		}
		this.despejar();
	}

	reservar(valor, alInicio) {
		const nuevo = { id: this.id(), v: valor, dir: this.libres.shift(), campo: 0 };
		this.fila = alInicio ? [nuevo, ...this.nodos] : [...this.nodos, nuevo];
		this.fuera = nuevo;
		this.memoria[nuevo.dir] = nuevo;
		this.tamano++;
		this.contar('reservas');
		this.paso('insertar.reserva', { valor: nuevo, dir: nuevo.dir, bits: enBinario(nuevo.dir) }, { nuevo: [nuevo] });
		return nuevo;
	}

	enlazarExtremo(nuevo, vecino, alInicio) {
		const nadie = { que: 'al otro lado, nadie', n: 0 };
		const suVecino = { que: `dirección de ${vecino.v}`, n: vecino.dir };
		nuevo.campo = this.combinar(alInicio ? [nadie, suVecino] : [suVecino, nadie], `campo de ${nuevo.v}`);
		this.contar('campos');
		this.paso('insertar.suCampo', { valor: nuevo, vecino, dir: vecino.dir, bits: enBinario(nuevo.campo) }, { nuevo: [nuevo] });

		const antes = vecino.campo;
		vecino.campo = this.combinar([{ que: `campo de ${vecino.v}`, n: antes }, { que: `dirección de ${nuevo.v}`, n: nuevo.dir }], 'campo nuevo');
		this.contar('campos');
		const opciones = this.opciones(antes, nuevo.dir, vecino.campo);
		this.paso('insertar.vecino', {
			valor: nuevo, vecino, antes: enBinario(antes), dir: enBinario(nuevo.dir), bits: enBinario(vecino.campo), ...opciones?.datos
		}, { nuevo: [nuevo], activo: [vecino] }, opciones?.extra);

		this.calculo = null;
		this.moverExtremo(alInicio, nuevo.dir);
		this.fuera = null;
		this.paso('insertar.extremo', { valor: nuevo, extremo: alInicio ? 'cabeza' : 'cola', dir: nuevo.dir }, { nuevo: [nuevo] });
	}

	moverExtremo(esCabeza, direccion) {
		if (esCabeza) {
			this.cabeza = direccion;
		}
		else {
			this.cola = direccion;
		}
	}

	/** Tres respuestas en orden: la buena y dos de quien confunde la regla de los bits. Con un 0 no hay nada que pensar. */
	opciones(una, otra, correcta) {
		if (una === 0 || otra === 0) {
			return null;
		}
		const alContrario = correcta ^ (2 ** BITS - 1);
		const malas = [una | otra, una & otra, alContrario, una].filter(n => n !== correcta);
		const n = [correcta, ...[...new Set(malas)].slice(0, 2)].sort((a, b) => a - b);
		return {
			datos: { uno: enBinario(n[0]), dos: enBinario(n[1]), tres: enBinario(n[2]) },
			extra: { respuesta: n.indexOf(correcta) }
		};
	}

	// ---- Recorrer -------------------------------------------------------------

	recorrer({ sentido }) {
		if (this.vacia()) {
			return;
		}
		const vistos = [];
		this.salir(sentido === 'atras' ? 'cola' : 'cabeza');
		for (;;) {
			const nodo = this.memoria[this.actual];
			const siguiente = this.deducir(nodo);
			vistos.push(nodo);
			if (siguiente === 0) {
				break;
			}
			// Se pregunta una vez, y no en el extremo: allí el campo ya es la dirección buscada.
			const pregunta = vistos.length === 2 ? { respuesta: 1 } : {};
			this.paso('recorrer.calcula', {
				actual: nodo, previa: enBinario(this.anterior), campo: enBinario(nodo.campo), dir: siguiente, bits: enBinario(siguiente), destino: this.memoria[siguiente]
			}, { visitado: vistos.slice(0, -1), activo: [nodo] }, pregunta);
			this.avanzar(siguiente, vistos);
		}
		this.paso('recorrer.fin', { ultimo: vistos.at(-1), valores: vistos.map(n => n.v) }, { visitado: vistos });
		this.despejar();
	}

	salir(extremo) {
		this.anterior = 0;
		this.actual = this[extremo];
		this.contar('visitas');
		const nodo = this.memoria[this.actual];
		this.paso('recorrer.sale', { actual: nodo, extremo }, { activo: [nodo] });
	}

	/** La dirección que sigue: la de donde venimos combinada con el campo del actual. */
	deducir(nodo) {
		const previo = this.memoria[this.anterior];
		const venimos = { que: previo ? `venimos de ${previo.v}` : 'no venimos de nadie', n: this.anterior };
		const siguiente = this.combinar([venimos, { que: `campo de ${nodo.v}`, n: nodo.campo }], 'dirección siguiente');
		this.salto = siguiente === 0 ? null : { de: nodo, a: this.memoria[siguiente] };
		return siguiente;
	}

	avanzar(siguiente, vistos) {
		this.anterior = this.actual;
		this.actual = siguiente;
		this.calculo = null;
		this.salto = null;
		this.contar('visitas');
		const nodo = this.memoria[siguiente];
		this.paso('recorrer.avanza', { actual: nodo, previo: this.memoria[this.anterior] }, { visitado: vistos, activo: [nodo] });
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminarInicio() {
		if (!this.vacia()) {
			this.quitarExtremo(true);
		}
	}

	eliminarFinal() {
		if (!this.vacia()) {
			this.quitarExtremo(false);
		}
	}

	quitarExtremo(esCabeza) {
		const nodo = this.memoria[esCabeza ? this.cabeza : this.cola];
		const extremo = esCabeza ? 'cabeza' : 'cola';
		this.fila = this.nodos;
		this.paso('eliminar.elegido', { nodo, extremo, dir: nodo.dir }, { borrar: [nodo] });
		if (this.tamano === 1) {
			this.cabeza = 0;
			this.cola = 0;
			this.fuera = nodo;
			this.paso('eliminar.unico', { nodo }, { borrar: [nodo] });
			this.liberar(nodo);
			return;
		}
		const vecino = this.memoria[nodo.campo];
		this.salto = { de: nodo, a: vecino };
		this.paso('eliminar.suVecino', { nodo, vecino, bits: enBinario(nodo.campo), dir: vecino.dir }, { borrar: [nodo], activo: [vecino] });

		this.salto = null;
		vecino.campo = this.combinar([{ que: `campo de ${vecino.v}`, n: vecino.campo }, { que: `dirección de ${nodo.v}`, n: nodo.dir }], 'campo nuevo');
		this.contar('campos');
		this.paso('eliminar.descuenta', { nodo, vecino, dir: enBinario(nodo.dir), bits: enBinario(vecino.campo) }, { borrar: [nodo], activo: [vecino] });

		this.calculo = null;
		this.moverExtremo(esCabeza, vecino.dir);
		this.fuera = nodo;
		this.paso('eliminar.extremo', { nodo, vecino, extremo, dir: vecino.dir }, { borrar: [nodo], activo: [vecino] });
		this.liberar(nodo);
	}

	liberar(nodo) {
		this.memoria[nodo.dir] = null;
		this.libres.push(nodo.dir);
		this.tamano--;
		this.despejar();
		this.paso('eliminar.fin', { nodo: { texto: nodo.v }, dir: nodo.dir, tamano: this.tamano });
	}

	eliminar({ valor }) {
		if (this.vacia()) {
			return;
		}
		const nodo = this.localizar(valor);
		if (!nodo) {
			this.despejar();
			return;
		}
		if (nodo.dir === this.cabeza || nodo.dir === this.cola) {
			const esCabeza = nodo.dir === this.cabeza;
			this.despejar();
			this.quitarExtremo(esCabeza);
			return;
		}
		this.quitarDelMedio(nodo);
	}

	/** Recorre desde la cabeza. Al parar, «anterior» y «actual» siguen puestos. */
	localizar(valor) {
		const vistos = [];
		this.salir('cabeza');
		for (;;) {
			const nodo = this.memoria[this.actual];
			this.contar('comparaciones');
			if (nodo.v === valor) {
				this.paso('buscar.igual', { actual: nodo }, { visitado: vistos, encontrado: [nodo] });
				return nodo;
			}
			const siguiente = this.deducir(nodo);
			if (siguiente === 0) {
				this.paso('buscar.no', { actual: nodo, valor }, { visitado: vistos, comparando: [nodo] });
				return null;
			}
			this.paso('buscar.distinto', { actual: nodo, valor, dir: siguiente, destino: this.memoria[siguiente] }, { visitado: vistos, comparando: [nodo] });
			vistos.push(nodo);
			this.avanzar(siguiente, vistos);
		}
	}

	quitarDelMedio(nodo) {
		this.fila = this.nodos;
		const a = this.memoria[this.anterior];
		const b = this.memoria[this.deducir(nodo)];
		this.paso('eliminar.vecinos', { nodo, a, b, dir: b.dir }, { borrar: [nodo], activo: [a, b] });
		this.salto = null;
		this.anterior = 0;
		this.actual = 0;
		this.cambiarVecino(a, nodo, b);
		this.fuera = nodo;
		this.cambiarVecino(b, nodo, a);
		this.liberar(nodo);
	}

	/** En el campo de «vecino» sale la dirección de «viejo» y entra la de «otro». */
	cambiarVecino(vecino, viejo, otro) {
		vecino.campo = this.combinar([
			{ que: `campo de ${vecino.v}`, n: vecino.campo },
			{ que: `sale ${viejo.v}`, n: viejo.dir },
			{ que: `entra ${otro.v}`, n: otro.dir }
		], 'campo nuevo');
		this.contar('campos');
		this.paso('eliminar.cambia', { vecino, nodo: viejo, otro, bits: enBinario(vecino.campo) }, { borrar: [viejo], activo: [vecino] });
	}

	// ---- Lo que no se puede, y lo que sale gratis -----------------------------

	quitarACiegas({ valor }) {
		if (this.vacia()) {
			return;
		}
		const nodo = this.nodos.find(n => n.v === valor);
		if (!nodo) {
			this.paso('ciegas.noEsta', { valor });
			return;
		}
		this.paso('ciegas.empieza', { nodo, dir: nodo.dir }, { activo: [nodo] });
		if (nodo.dir === this.cabeza || nodo.dir === this.cola) {
			this.paso('ciegas.extremo', { nodo, extremo: nodo.dir === this.cabeza ? 'cabeza' : 'cola' }, { encontrado: [nodo] });
			return;
		}
		this.parejas = this.parejasDe(nodo);
		this.contar('calculos', this.parejas.length);
		this.paso('ciegas.parejas', { nodo, campo: enBinario(nodo.campo), cuantas: this.parejas.length }, { error: [nodo] }, { respuesta: 1 });
		this.despejar();
	}

	/** Parejas de vecinos que darían ese campo. Ninguno puede ser el propio nodo ni, estando en medio, faltar. */
	parejasDe({ dir, campo }) {
		return this.memoria.map((_, a) => [a, a ^ campo]).filter(([a, b]) => a > 0 && a < b && a !== dir && b !== dir);
	}

	invertir() {
		if (this.tamano < 2) {
			this.paso('invertir.trivial');
			return;
		}
		this.fila = this.nodos;
		[this.cabeza, this.cola] = [this.cola, this.cabeza];
		const extremos = { cabeza: this.memoria[this.cabeza], cola: this.memoria[this.cola] };
		this.paso('invertir.extremos', extremos, { activo: [extremos.cabeza, extremos.cola] }, { respuesta: 2 });
		this.despejar();
		this.paso('invertir.fin', { valores: this.nodos.map(n => n.v) });
	}

	vaciar() {
		if (this.vacia()) {
			return;
		}
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		const { nodos } = this;
		return nodos.length === 0 ? 'Lista vacía: la cabeza y la cola guardan un 0.' : `Lista de ${nodos.length}, de cabeza a cola: ${nodos.map(n => n.v).join(', ')}.`;
	}
}
