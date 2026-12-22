import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

/** Nodos que caben en el dibujo de la dinámica. */
export const MAXIMO = 8;
/** De los que han salido, cuántos se siguen viendo. */
export const SALIDAS_VISIBLES = 6;

/** Lo que comparten las dos pilas: el turno de llegada, los que han salido y mirar la cima. */
class Pila extends Modelo {
	empezar() {
		this.llegadas = 0;
		this.salidas = [];
		this.sacados = 0;
	}

	/** Cada valor recuerda cuántos llegaron antes. Así se comprueba el orden de la pila. */
	conTurno(objeto) {
		this.llegadas++;
		return { ...objeto, turno: this.llegadas };
	}

	consultar() {
		const deArriba = this.enOrden.at(-1);
		if (!deArriba) {
			this.paso(this.claves.nadaQueMirar);
			return;
		}
		this.paso('consultar', { valor: deArriba }, { encontrado: [deArriba] });
	}

	/** El primer paso al sacar es el mismo en las dos: se entrega una copia del valor. */
	entregar(deArriba) {
		this.salidas.push({ ...this.copia(deArriba), turno: deArriba.turno });
		this.sacados++;
		if (this.salidas.length > SALIDAS_VISIBLES) {
			this.salidas.shift();
		}
		const base = this.enOrden[0];
		if (base === deArriba) {
			this.paso('desapilar.unico', { valor: deArriba }, { borrar: [deArriba] });
		}
		else {
			this.paso('desapilar.sale', { valor: deArriba, base }, { borrar: [deArriba] }, preguntarCual(base, deArriba));
		}
	}

	/** De la base a la cima. */
	get valores() {
		return this.enOrden.map(d => d.v);
	}

	describir() {
		const { valores } = this;
		return valores.length === 0 ? 'Pila vacía.' : `Pila, de la cima a la base: ${valores.reverse().map(mostrar).join(', ')}.`;
	}
}

/** ¿Sale el de abajo o el de arriba? Si valen lo mismo, la pregunta sobra. */
function preguntarCual(base, cima) {
	if (base.v === cima.v) {
		return {};
	}
	const correcta = cima.turno % 2;
	return { respuesta: { correcta, opciones: correcta ? ['{base}', '{valor}'] : ['{valor}', '{base}'] } };
}

// ---- Sobre un arreglo ---------------------------------------------------------

/**
 * «cima» es la posición del último valor, o −1 si no hay ninguno. Al desapilar no
 * se borra nada: lo que queda escrito por encima de la cima se marca como «resto».
 * «llega» es el valor que todavía está fuera, esperando para entrar.
 */
export class PilaEstatica extends Pila {
	crear({ capacidad = 5 } = {}) {
		this.empezar();
		this.casillas = Array(capacidad).fill(null);
		this.cima = -1;
		this.llega = null;
	}

	get claves() {
		return { nadaQueMirar: 'estatica.consultar.vacia' };
	}

	get enOrden() {
		return this.casillas.slice(0, this.cima + 1).filter(d => d && !d.resto);
	}

	apilar({ valor }) {
		this.llega = this.conTurno(this.dato(valor));
		this.paso('estatica.apilar.llega', { valor: this.llega }, { nuevo: [this.llega] });
		if (this.cima === this.casillas.length - 1) {
			this.rechazar();
			return;
		}
		this.subirCima();
		this.guardar();
	}

	rechazar() {
		const { cima } = this;
		this.paso('estatica.apilar.llena', { valor: this.llega, ultima: cima, deArriba: this.casillas[cima], base: this.casillas[0] }, { borrar: [this.llega] }, { respuesta: 1 });
		this.llega = null;
	}

	subirCima() {
		const deArriba = this.casillas[this.cima];
		this.cima++;
		const marcas = { nuevo: [this.llega], activo: [`a[${this.cima}]`] };
		if (deArriba) {
			this.paso('estatica.apilar.sube', { valor: this.llega, deArriba, posicion: this.cima }, marcas, { respuesta: 1 });
		}
		else {
			this.paso('estatica.apilar.primera', { valor: this.llega }, marcas);
		}
	}

	guardar() {
		const resto = this.casillas[this.cima];
		const valor = this.llega;
		this.casillas[this.cima] = valor;
		this.llega = null;
		this.contar('movimientos');
		if (resto) {
			this.paso('estatica.apilar.pisa', { valor, posicion: this.cima, resto: { texto: resto.v } }, { nuevo: [valor] });
		}
		else {
			this.paso('estatica.apilar.entra', { valor, posicion: this.cima }, { nuevo: [valor] });
		}
	}

	desapilar() {
		if (this.cima === -1) {
			this.contarSubdesbordamiento();
			return;
		}
		const valor = this.casillas[this.cima];
		this.contar('movimientos');
		this.entregar(valor);
		valor.resto = true;
		this.cima--;
		if (this.cima === -1) {
			this.paso('estatica.desapilar.queda', { valor });
		}
		else {
			this.paso('estatica.desapilar.baja', { valor, posicion: this.cima, nuevo: this.casillas[this.cima] }, { activo: [this.casillas[this.cima]] });
		}
	}

	/** Si en la base queda un resto escrito, engaña: parece que aún se puede sacar. */
	contarSubdesbordamiento() {
		const resto = this.casillas[0];
		if (resto) {
			this.paso('estatica.desapilar.vaciaConRestos', { resto }, {}, { respuesta: 1 });
		}
		else {
			this.paso('estatica.desapilar.vacia');
		}
	}

	vaciar() {
		if (this.cima === -1) {
			this.paso('vaciar.nada');
			return;
		}
		this.casillas.forEach(d => { d && (d.resto = true); });
		this.cima = -1;
		this.paso('estatica.vaciar');
	}
}

// ---- Sobre una lista enlazada -------------------------------------------------

/**
 * La cima es la cabeza de una lista simple: cada nodo señala al que tiene debajo.
 * «aparte» es el nodo que está en memoria pero fuera de la pila: el que aún no ha
 * entrado o el que ya ha salido.
 */
export class PilaDinamica extends Pila {
	crear() {
		this.empezar();
		this.cima = null;
		this.aparte = null;
		this.tamano = 0;
	}

	get claves() {
		return { nadaQueMirar: 'dinamica.consultar.vacia' };
	}

	/** Los nodos a los que se llega desde la cima. */
	get nodos() {
		const nodos = [];
		for (let n = this.cima; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	get enOrden() {
		return this.nodos.reverse();
	}

	apilar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('dinamica.apilar.tope', { valor, maximo: MAXIMO });
			return;
		}
		const nuevo = this.conTurno({ id: this.id(), v: valor, sig: null });
		this.aparte = nuevo;
		this.contar('reservas');
		this.paso('dinamica.apilar.nuevo', { valor: nuevo }, { nuevo: [nuevo] });

		const deArriba = this.cima;
		if (deArriba) {
			nuevo.sig = deArriba;
			this.contar('enlaces');
			this.paso('dinamica.apilar.enlaza', { valor: nuevo, deArriba }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] }, { respuesta: 0 });
		}

		this.cima = nuevo;
		this.aparte = null;
		this.tamano++;
		this.contar('enlaces');
		this.paso(deArriba ? 'dinamica.apilar.sube' : 'dinamica.apilar.primero', { valor: nuevo }, { nuevo: [nuevo] });
	}

	desapilar() {
		const nodo = this.cima;
		if (!nodo) {
			this.paso('dinamica.desapilar.vacia');
			return;
		}
		this.entregar(nodo);
		this.bajarCima();
		const nuevo = this.cima;
		if (nuevo) {
			this.paso('dinamica.desapilar.baja', { valor: nodo, nuevo }, { borrar: [nodo], activo: [nuevo] }, { respuesta: 1 });
		}
		else {
			this.paso('dinamica.desapilar.queda', { valor: nodo }, { borrar: [nodo] });
		}
		this.liberar();
		this.paso('dinamica.desapilar.libera', { valor: { texto: nodo.v } });
	}

	/** La cima pasa al nodo de debajo. El de arriba queda aparte, pendiente de liberar. */
	bajarCima() {
		this.aparte = this.cima;
		this.cima = this.cima.sig;
		this.tamano--;
		this.contar('enlaces');
	}

	liberar() {
		this.aparte = null;
		this.contar('liberados');
	}

	vaciar() {
		const cuantos = this.tamano;
		if (cuantos === 0) {
			this.paso('vaciar.nada');
			return;
		}
		const primero = this.cima;
		this.bajarCima();
		if (cuantos === 1) {
			this.paso('dinamica.vaciar.unico', { valor: primero }, { borrar: [primero] });
			this.liberar();
			this.paso('dinamica.desapilar.libera', { valor: { texto: primero.v } });
			return;
		}
		this.paso('dinamica.vaciar.primero', { valor: primero, nuevo: this.cima }, { borrar: [primero] });
		this.liberar();
		while (this.cima) {
			this.bajarCima();
			this.liberar();
		}
		this.paso('dinamica.vaciar.fin', { cuantos });
	}
}
