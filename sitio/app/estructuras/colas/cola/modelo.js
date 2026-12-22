import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO = 10;

/** Lo que comparten las tres colas: el turno de llegada y mirar el frente. */
class Cola extends Modelo {
	/** Cada dato recuerda cuántos llegaron antes. Así se comprueba que nadie se cuela. */
	conTurno(objeto) {
		this.llegadas++;
		return { ...objeto, turno: this.llegadas };
	}

	consultar() {
		const primero = this.enOrden[0];
		if (!primero) {
			this.paso(this.claveVacia);
			return;
		}
		this.paso('consultar', { valor: primero }, { encontrado: [primero] });
	}

	/** El primer paso al sacar es el mismo en las tres. La pregunta sobra si no hay duda. */
	contarSalida(primero, ultimo) {
		const hayDuda = primero.v !== ultimo.v;
		this.paso('desencolar.sale', { valor: primero, ultimo }, { borrar: [primero] }, hayDuda ? { respuesta: 1 } : {});
	}

	get valores() {
		return this.enOrden.map(d => d.v);
	}

	describir() {
		const { valores } = this;
		return valores.length === 0 ? 'Cola vacía.' : `Cola de ${valores.length}, del frente al final: ${valores.map(mostrar).join(', ')}.`;
	}
}

// ---- Sobre un arreglo ---------------------------------------------------------

/**
 * Lo común a las dos colas con arreglo. «frente» es la posición del primero y
 * «final», la del último. «llega» y «sale» son datos que están fuera del arreglo:
 * el que espera para entrar y el que acaba de salir.
 */
class ColaEnArreglo extends Cola {
	empezar(capacidad) {
		this.casillas = Array(capacidad).fill(null);
		this.frente = 0;
		this.llegadas = 0;
		this.llega = null;
		this.sale = null;
	}

	guardarLlegada() {
		this.casillas[this.final] = this.llega;
		this.llega = null;
		this.contar('movimientos');
		const valor = this.casillas[this.final];
		this.paso(this.frente === this.final ? 'encolar.unico' : 'encolar.entra', { valor, posicion: this.final }, { nuevo: [valor] });
	}

	rechazar(clave, datos, respuesta) {
		this.paso(clave, { valor: this.llega, ...datos }, { borrar: [this.llega] }, { respuesta });
		this.llega = null;
	}

	retirarPrimero() {
		const ultimo = this.casillas[this.final];
		this.sale = this.casillas[this.frente];
		this.casillas[this.frente] = null;
		this.contar('movimientos');
		this.contarSalida(this.sale, ultimo);
	}
}

/** Frente y final solo avanzan: las casillas que deja el frente no se reutilizan. */
export class ColaLineal extends ColaEnArreglo {
	crear({ capacidad = 6 } = {}) {
		this.empezar(capacidad);
		this.final = -1;
	}

	get claveVacia() {
		return 'lineal.vacia';
	}

	get enOrden() {
		return this.casillas.filter(Boolean);
	}

	encolar({ valor }) {
		this.llega = this.conTurno(this.dato(valor));
		this.paso('lineal.encolar.llega', { valor: this.llega }, { nuevo: [this.llega] });
		if (this.final === this.casillas.length - 1) {
			const quedanLibres = this.frente > 0;
			this.rechazar(quedanLibres ? 'lineal.encolar.falsa' : 'lineal.encolar.llena', {}, quedanLibres ? 1 : undefined);
			return;
		}
		this.final++;
		this.paso('lineal.encolar.avanza', { valor: this.llega, posicion: this.final }, { nuevo: [this.llega], activo: [`a[${this.final}]`] }, this.frente > 0 ? { respuesta: 1 } : {});
		this.guardarLlegada();
	}

	desencolar() {
		if (this.frente > this.final) {
			this.paso('lineal.vacia');
			return;
		}
		this.retirarPrimero();
		this.frente++;
		if (this.frente > this.final) {
			this.paso('lineal.desencolar.ultimo', {}, { borrar: [this.sale] });
		}
		else {
			const nuevo = this.casillas[this.frente];
			this.paso('lineal.desencolar.avanza', { nuevo, gastada: this.frente - 1 }, { borrar: [this.sale], activo: [nuevo] });
		}
		this.sale = null;
	}

	/** Corre los datos al principio. Es el remedio caro: mueve todos los que haya. */
	compactar() {
		const hueco = this.frente;
		if (hueco === 0) {
			this.paso('lineal.compactar.nada');
			return;
		}
		const datos = this.enOrden;
		if (datos.length === 0) {
			this.frente = 0;
			this.final = -1;
			this.paso('lineal.compactar.vacia');
			return;
		}
		this.paso('lineal.compactar.inicio', { gastadas: hueco });
		this.correr(this.frente, hueco);
		this.paso('lineal.compactar.primero', { valor: datos[0] }, { activo: [datos[0]] });
		if (datos.length > 1) {
			for (let i = this.frente + 1; i <= this.final; i++) {
				this.correr(i, hueco);
			}
			this.paso('lineal.compactar.resto', {}, { activo: datos.slice(1) });
		}
		this.frente = 0;
		this.final -= hueco;
		this.paso('lineal.compactar.fin', { movimientos: datos.length });
	}

	correr(posicion, hueco) {
		this.casillas[posicion - hueco] = this.casillas[posicion];
		this.casillas[posicion] = null;
		this.contar('movimientos');
	}

	vaciar() {
		this.crear({ capacidad: this.casillas.length });
		this.paso('lineal.vaciar');
	}

	describir() {
		return this.frente > 0 ? `${super.describir()} Casillas gastadas: ${this.frente}.` : super.describir();
	}
}

/**
 * Tras la última casilla viene la primera. Con los punteros solos no se distingue
 * la cola llena de la vacía (en las dos, el final queda en la casilla anterior al
 * frente), así que se lleva la cuenta en «contador».
 */
export class ColaCircular extends ColaEnArreglo {
	crear({ capacidad = 6 } = {}) {
		this.empezar(capacidad);
		this.final = capacidad - 1;
		this.contador = 0;
	}

	get claveVacia() {
		return 'circular.vacia';
	}

	/** Los ocupados, empezando por el frente y dando la vuelta. */
	get enOrden() {
		const n = this.casillas.length;
		return this.casillas.map((_, k) => this.casillas[(this.frente + k) % n]).filter(Boolean);
	}

	siguiente(posicion) {
		return (posicion + 1) % this.casillas.length;
	}

	encolar({ valor }) {
		const capacidad = this.casillas.length;
		this.llega = this.conTurno(this.dato(valor));
		this.paso('circular.encolar.llega', { valor: this.llega, contador: this.contador, capacidad }, { nuevo: [this.llega], activo: ['contador'] });
		if (this.contador === capacidad) {
			this.rechazar('circular.encolar.llena', { capacidad, siguiente: this.frente, primero: this.casillas[this.frente] }, 1);
			return;
		}
		this.avanzarFinal();
		this.guardarLlegada();
		this.contador++;
		this.paso(this.contador === capacidad ? 'circular.encolar.completa' : 'circular.encolar.cuenta', { contador: this.contador, capacidad }, { activo: ['contador'] });
	}

	avanzarFinal() {
		const antes = this.final;
		this.final = this.siguiente(antes);
		const datos = { valor: this.llega, posicion: this.final, ultima: antes, capacidad: this.casillas.length };
		const marcas = { nuevo: [this.llega], activo: [`a[${this.final}]`, this.final === 0 && this.contador > 0 ? 'vuelta' : null] };
		if (this.contador === 0) {
			this.paso('circular.encolar.vacia', datos, marcas);
		}
		else if (this.final === 0) {
			this.paso('circular.encolar.vuelta', datos, marcas, { respuesta: 0 });
		}
		else {
			this.paso('circular.encolar.avanza', datos, marcas);
		}
	}

	desencolar() {
		if (this.contador === 0) {
			this.paso('circular.vacia');
			return;
		}
		this.retirarPrimero();
		this.avanzarFrente();
		this.contador--;
		this.paso(this.contador === 0 ? 'circular.desencolar.vacia' : 'circular.desencolar.cuenta', { contador: this.contador, capacidad: this.casillas.length }, { borrar: [this.sale], activo: ['contador'] });
		this.sale = null;
	}

	avanzarFrente() {
		const antes = this.frente;
		this.frente = this.siguiente(antes);
		const nuevo = this.casillas[this.frente];
		const marcas = { borrar: [this.sale], activo: [`a[${this.frente}]`, this.frente === 0 ? 'vuelta' : null] };
		if (this.frente === 0) {
			this.paso('circular.desencolar.vuelta', { ultima: antes, capacidad: this.casillas.length }, marcas, { respuesta: 0 });
		}
		else if (nuevo) {
			this.paso('circular.desencolar.avanza', { posicion: this.frente, nuevo, libre: antes }, marcas);
		}
		else {
			this.paso('circular.desencolar.sinNadie', { posicion: this.frente }, marcas);
		}
	}

	vaciar() {
		this.crear({ capacidad: this.casillas.length });
		this.paso('circular.vaciar');
	}

	describir() {
		return `${super.describir()} El contador marca ${this.contador} de ${this.casillas.length}.`;
	}
}

// ---- Sobre una lista enlazada -------------------------------------------------

/**
 * Lista simple con un puntero a cada extremo. «nuevo» es el nodo que aún no está
 * enganchado y «sale», el que ya se ha soltado pero sigue en memoria.
 */
export class ColaDinamica extends Cola {
	crear() {
		this.frente = null;
		this.final = null;
		this.llegadas = 0;
		this.nuevo = null;
		this.sale = null;
	}

	get claveVacia() {
		return 'dinamica.vacia';
	}

	/** Los nodos a los que se llega desde el frente. */
	get enOrden() {
		const nodos = [];
		for (let n = this.frente; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	encolar({ valor }) {
		if (this.enOrden.length >= MAXIMO) {
			this.paso('dinamica.encolar.tope', { maximo: MAXIMO });
			return;
		}
		const nuevo = this.conTurno({ id: this.id(), v: valor, sig: null });
		this.nuevo = nuevo;
		this.contar('reservas');
		this.paso('dinamica.encolar.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		const ultimo = this.final;
		if (ultimo) {
			ultimo.sig = nuevo;
			this.contar('enlaces');
			this.paso('dinamica.encolar.enlaza', { valor: nuevo, ultimo }, { nuevo: [nuevo], activo: [`${ultimo.id}.sig`] }, { respuesta: 0 });
		}
		else {
			this.frente = nuevo;
			this.contar('enlaces');
			this.paso('dinamica.encolar.frente', { valor: nuevo }, { nuevo: [nuevo] }, { respuesta: 2 });
		}
		this.nuevo = null;
		this.final = nuevo;
		this.contar('enlaces');
		this.paso(ultimo ? 'dinamica.encolar.final' : 'dinamica.encolar.finalUnico', { valor: nuevo }, { nuevo: [nuevo] });
	}

	desencolar() {
		const primero = this.frente;
		if (!primero) {
			this.paso('dinamica.vacia');
			return;
		}
		this.sale = primero;
		this.contarSalida(primero, this.final);
		this.frente = primero.sig;
		this.contar('enlaces');
		if (this.frente) {
			this.paso('dinamica.desencolar.avanza', { valor: primero, nuevo: this.frente }, { borrar: [primero], activo: [this.frente] });
		}
		else {
			this.paso('dinamica.desencolar.frenteNulo', { valor: primero }, { borrar: [primero] });
			this.final = null;
			this.contar('enlaces');
			this.paso('dinamica.desencolar.finalNulo', { valor: primero }, { borrar: [primero] }, { respuesta: 1 });
		}
		this.sale = null;
		this.paso(this.frente ? 'dinamica.desencolar.libera' : 'dinamica.desencolar.queda', { valor: { texto: mostrar(primero.v) } });
	}

	vaciar() {
		this.crear();
		this.paso('dinamica.vaciar');
	}
}
