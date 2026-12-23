import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO_NODOS = 8;
export const MAXIMO_DENTRO = 7;
const SALIDAS_VISIBLES = 10;

const OTRO = { frente: 'final', final: 'frente' };

/** Qué opción es la buena en las preguntas del arreglo, según el extremo que se mueve. */
const RESPUESTA_AL_ENTRAR = { 'final.vuelta': 1, 'frente.vuelta': 1, frente: 2 };
const RESPUESTA_AL_SALIR = { frente: 1, final: 2 };

/** Lo que comparten todas: cuatro operaciones, dos por cada extremo. */
class Bicola extends Modelo {
	insertarFrente({ valor }) {
		this.insertar(valor, 'frente');
	}

	insertarFinal({ valor }) {
		this.insertar(valor, 'final');
	}

	quitarFrente() {
		this.quitar('frente');
	}

	quitarFinal() {
		this.quitar('final');
	}

	mirar() {
		const primero = this.enOrden[0];
		const ultimo = this.enOrden.at(-1);
		if (!primero) {
			this.paso('vacia');
		}
		else if (primero === ultimo) {
			this.paso('mirar.unico', { valor: primero }, { encontrado: [primero] });
		}
		else {
			this.paso('mirar', { primero, ultimo }, { encontrado: [primero, ultimo] });
		}
	}

	get valores() {
		return this.enOrden.map(d => d.v);
	}

	describir() {
		const { valores } = this;
		const datos = valores.length === 1 ? 'dato' : 'datos';
		return valores.length === 0 ? 'Bicola vacía.' : `Bicola con ${valores.length} ${datos}, del frente al final: ${valores.join(', ')}.`;
	}
}

// ---- Sobre un arreglo circular ------------------------------------------------

/**
 * «frente» es la posición del primero y «final», la del último; tras la última
 * casilla viene la primera. Con los punteros solos no se distingue llena de vacía,
 * así que se lleva la cuenta en «contador».
 *
 * «fuera» es el dato que espera para entrar o que acaba de salir.
 */
export class BicolaArreglo extends Bicola {
	crear({ capacidad = 6 } = {}) {
		this.casillas = Array(capacidad).fill(null);
		this.frente = 0;
		this.final = capacidad - 1;
		this.contador = 0;
		this.fuera = null;
	}

	get enOrden() {
		const n = this.casillas.length;
		return this.casillas.map((_, k) => this.casillas[(this.frente + k) % n]).filter(Boolean);
	}

	avanzar(extremo) {
		this[extremo] = (this[extremo] + 1) % this.casillas.length;
	}

	/** Se suma la capacidad antes de dividir: el resto de −1 no sería una posición. */
	retroceder(extremo) {
		const n = this.casillas.length;
		this[extremo] = (this[extremo] - 1 + n) % n;
	}

	// ---- Insertar ---------------------------------------------------------------

	insertar(valor, extremo) {
		const capacidad = this.casillas.length;
		const nuevo = this.dato(valor);
		this.fuera = { dato: nuevo, extremo, sentido: 'llega' };
		this.paso('arreglo.llega', { valor: nuevo, extremo, contador: this.contador, capacidad }, { nuevo: [nuevo], activo: ['contador'] });
		if (this.contador === capacidad) {
			this.paso('arreglo.llena', { valor: nuevo, capacidad }, { borrar: [nuevo] });
			this.fuera = null;
			return;
		}
		this.hacerSitio(nuevo, extremo);
		const posicion = this[extremo];
		this.casillas[posicion] = nuevo;
		this.fuera = null;
		this.contar('movimientos');
		this.paso(this.contador === 0 ? 'arreglo.guarda.unico' : `arreglo.guarda.${extremo}`, { valor: nuevo, posicion }, { nuevo: [nuevo] });
		this.contador++;
		this.paso(this.contador === capacidad ? 'arreglo.cuenta.llena' : 'arreglo.cuenta.sube', { contador: this.contador, capacidad }, { activo: ['contador'] });
	}

	/** Para que entre alguien, el puntero se aleja de los demás: el final avanza y el frente retrocede. */
	hacerSitio(nuevo, extremo) {
		const antes = this[extremo];
		const trasElFinal = (this.final + 1) % this.casillas.length;
		if (extremo === 'final') {
			this.avanzar('final');
		}
		else {
			this.retroceder('frente');
		}
		const posicion = this[extremo];
		const daLaVuelta = Math.abs(posicion - antes) > 1;
		const datos = { valor: nuevo, antes, posicion, trasElFinal, capacidad: this.casillas.length };
		const marcas = { nuevo: [nuevo], activo: [`a[${posicion}]`, daLaVuelta ? 'vuelta' : null] };
		if (this.contador === 0) {
			this.paso('arreglo.entrar.vacia', { ...datos, extremo, otro: OTRO[extremo], verbo: extremo === 'final' ? 'avanza' : 'retrocede' }, marcas);
			return;
		}
		// Con una sola casilla libre, los dos extremos llevan a la misma y la pregunta sobra.
		const hayDuda = extremo === 'frente' && posicion !== trasElFinal;
		this.paso(`arreglo.entrar.${extremo}${daLaVuelta ? '.vuelta' : ''}`, datos, marcas, daLaVuelta || hayDuda ? { respuesta: RESPUESTA_AL_ENTRAR[`${extremo}${daLaVuelta ? '.vuelta' : ''}`] } : {});
	}

	// ---- Quitar -----------------------------------------------------------------

	quitar(extremo) {
		if (this.contador === 0) {
			this.paso('vacia', {}, { activo: ['contador'] });
			return;
		}
		const dato = this.casillas[this[extremo]];
		this.casillas[this[extremo]] = null;
		this.fuera = { dato, extremo, sentido: 'sale' };
		this.contar('movimientos');
		this.paso(`sale.${extremo}`, { valor: dato }, { borrar: [dato] });
		this.recoger(extremo);
		this.contador--;
		this.paso(this.contador === 0 ? 'arreglo.cuenta.vacia' : 'arreglo.cuenta.baja', { contador: this.contador, capacidad: this.casillas.length }, { borrar: [dato], activo: ['contador'] });
		this.fuera = null;
	}

	/** Al salir alguien, el puntero se acerca a los que quedan: justo al revés que al entrar. */
	recoger(extremo) {
		const antes = this[extremo];
		if (extremo === 'frente') {
			this.avanzar('frente');
		}
		else {
			this.retroceder('final');
		}
		const posicion = this[extremo];
		const daLaVuelta = Math.abs(posicion - antes) > 1;
		const nuevo = this.casillas[posicion];
		const datos = { antes, posicion, capacidad: this.casillas.length };
		const marcas = { borrar: [this.fuera.dato], activo: [`a[${posicion}]`, daLaVuelta ? 'vuelta' : null] };
		if (!nuevo) {
			this.paso('arreglo.salir.sinNadie', { ...datos, extremo }, marcas);
		}
		else if (daLaVuelta) {
			this.paso(`arreglo.salir.${extremo}.vuelta`, datos, marcas, { respuesta: RESPUESTA_AL_SALIR[extremo] });
		}
		else {
			this.paso(`arreglo.salir.${extremo}`, { ...datos, nuevo }, marcas);
		}
	}

	vaciar() {
		this.crear({ capacidad: this.casillas.length });
		this.paso('arreglo.vaciar');
	}

	describir() {
		return `${super.describir()} El contador marca ${this.contador} de ${this.casillas.length}.`;
	}
}

// ---- Sobre una lista doble ----------------------------------------------------

/** Hacia dentro y hacia fuera de la lista, vistos desde cada extremo. */
const HACIA_DENTRO = { frente: 'sig', final: 'ant' };
const HACIA_FUERA = { frente: 'ant', final: 'sig' };

/**
 * «frente» y «final» señalan nodos con dos enlaces. «fuera» es el nodo que aún no
 * está enganchado o que ya se ha soltado, pero sigue en memoria.
 */
export class BicolaLista extends Bicola {
	crear() {
		this.frente = null;
		this.final = null;
		this.fuera = null;
	}

	/** Los nodos a los que se llega desde el frente. */
	get enOrden() {
		const nodos = [];
		for (let n = this.frente; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	insertar(valor, extremo) {
		if (this.enOrden.length >= MAXIMO_NODOS) {
			this.paso('lista.tope', { maximo: MAXIMO_NODOS });
			return;
		}
		const nuevo = { id: this.id(), v: valor, ant: null, sig: null };
		this.fuera = { nodo: nuevo, extremo };
		this.contar('reservas');
		this.paso('lista.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		const vecino = this[extremo];
		if (!vecino) {
			this.senalarUnico(nuevo, extremo);
			return;
		}
		nuevo[HACIA_DENTRO[extremo]] = vecino;
		this.contar('enlaces');
		this.paso(`lista.entrar.${extremo}.suyo`, { valor: nuevo, vecino }, { nuevo: [nuevo], activo: [`${nuevo.id}.${HACIA_DENTRO[extremo]}`] });
		vecino[HACIA_FUERA[extremo]] = nuevo;
		this.contar('enlaces');
		this.paso(`lista.entrar.${extremo}.vecino`, { valor: nuevo, vecino }, { nuevo: [nuevo], activo: [`${vecino.id}.${HACIA_FUERA[extremo]}`] });
		this[extremo] = nuevo;
		this.contar('enlaces');
		this.fuera = null;
		this.paso(`lista.entrar.${extremo}.puntero`, { valor: nuevo }, { nuevo: [nuevo] });
	}

	/** Con la bicola vacía no hay vecino al que enlazar: los dos punteros van al mismo nodo. */
	senalarUnico(nuevo, extremo) {
		const otro = OTRO[extremo];
		this[extremo] = nuevo;
		this.contar('enlaces');
		this.paso('lista.entrar.unico', { valor: nuevo, extremo }, { nuevo: [nuevo] });
		this[otro] = nuevo;
		this.contar('enlaces');
		this.fuera = null;
		this.paso('lista.entrar.unico.otro', { valor: nuevo, otro }, { nuevo: [nuevo] });
	}

	quitar(extremo) {
		const nodo = this[extremo];
		if (!nodo) {
			this.paso('vacia');
			return;
		}
		const vecino = nodo[HACIA_DENTRO[extremo]];
		this.fuera = { nodo, extremo };
		this.paso(`sale.${extremo}`, { valor: nodo }, { borrar: [nodo] });
		if (vecino) {
			// Con dos nodos, el vecino está en el otro extremo y se llega a él por los dos caminos.
			const hayDuda = extremo === 'final' && vecino !== this.frente;
			this[extremo] = vecino;
			this.contar('enlaces');
			this.paso(`lista.salir.${extremo}.puntero`, { valor: nodo, vecino }, { borrar: [nodo], activo: [vecino] }, hayDuda ? { respuesta: 1 } : {});
			vecino[HACIA_FUERA[extremo]] = null;
			this.contar('enlaces');
			this.paso(`lista.salir.${extremo}.suelta`, { valor: nodo, vecino }, { borrar: [nodo], activo: [vecino] });
		}
		else {
			this.soltarUnico(nodo, extremo);
		}
		this.fuera = null;
		this.paso('lista.salir.libera', { valor: { texto: nodo.v } });
	}

	soltarUnico(nodo, extremo) {
		const otro = OTRO[extremo];
		this[extremo] = null;
		this.contar('enlaces');
		this.paso('lista.salir.unico', { valor: nodo, extremo }, { borrar: [nodo] });
		this[otro] = null;
		this.contar('enlaces');
		this.paso('lista.salir.unico.otro', { valor: nodo, otro }, { borrar: [nodo] });
	}

	vaciar() {
		this.crear();
		this.paso('lista.vaciar');
	}
}

// ---- Restringidas -------------------------------------------------------------

/**
 * Aquí importa por dónde se entra y por dónde se sale, no cómo se guarda: los
 * datos van en una lista sencilla, del frente al final. Cada uno recuerda su
 * turno de llegada y el lado por el que entró.
 *
 * «enPuerta» son los que están cruzando una puerta: { dato, extremo, sentido }.
 * «salieron» guarda solo los últimos; «salidas» los cuenta todos.
 */
class BicolaRestringida extends Bicola {
	crear() {
		this.enOrden = [];
		this.enPuerta = [];
		this.salieron = [];
		this.salidas = 0;
		this.llegadas = 0;
	}

	estaAbierta(sentido, extremo) {
		return this.puertas[sentido].includes(extremo);
	}

	insertar(valor, extremo) {
		if (!this.estaAbierta('entra', extremo)) {
			const dato = this.dato(valor);
			this.enPuerta = [{ dato, extremo, sentido: 'entra' }];
			this.paso('restringida.cerrada.entrada', { valor: dato }, { borrar: [dato], error: [`entra.${extremo}`] });
			this.enPuerta = [];
			return;
		}
		if (this.enOrden.length >= MAXIMO_DENTRO) {
			this.paso('restringida.tope', { maximo: MAXIMO_DENTRO });
			return;
		}
		this.llegadas++;
		const nuevo = { ...this.dato(valor), turno: this.llegadas, extremo, desde: `entra.${extremo}` };
		const vecino = extremo === 'frente' ? this.enOrden[0] : this.enOrden.at(-1);
		if (extremo === 'frente') {
			this.enOrden.unshift(nuevo);
		}
		else {
			this.enOrden.push(nuevo);
		}
		const hayDuda = extremo === 'frente' && vecino && vecino.v !== nuevo.v;
		this.contar('movimientos');
		this.paso(vecino ? `restringida.entrar.${extremo}` : 'restringida.entrar.unico', { valor: nuevo, extremo, vecino }, { nuevo: [nuevo], activo: [`entra.${extremo}`] }, hayDuda ? { respuesta: 1 } : {});
	}

	quitar(extremo) {
		if (!this.estaAbierta('sale', extremo)) {
			this.paso('restringida.cerrada.salida', {}, { error: [`sale.${extremo}`] });
			return;
		}
		if (this.enOrden.length === 0) {
			this.paso('vacia');
			return;
		}
		const dato = this.sacar(extremo);
		const marcas = { borrar: [dato], activo: [`sale.${extremo}`] };
		if (this.enOrden.length === 0) {
			this.paso('restringida.sale.unico', { valor: dato }, marcas);
		}
		else {
			this.contarSalida(dato, extremo, marcas);
		}
		this.despedir();
		const nuevo = extremo === 'frente' ? this.enOrden[0] : this.enOrden.at(-1);
		this.paso(nuevo ? `restringida.queda.${extremo}` : 'restringida.queda.vacia', { nuevo });
	}

	/** Saca al de ese extremo y lo deja en la puerta. */
	sacar(extremo) {
		const dato = extremo === 'frente' ? this.enOrden.shift() : this.enOrden.pop();
		this.enPuerta.push({ dato, extremo, sentido: 'sale' });
		this.contar('movimientos');
		return dato;
	}

	/** Los de la puerta pasan a la fila de los que ya se fueron. */
	despedir() {
		this.salidas += this.enPuerta.length;
		this.salieron = [...this.salieron, ...this.enPuerta.map(p => p.dato)].slice(-SALIDAS_VISIBLES);
		this.enPuerta = [];
	}

	/** Solo se conservan los últimos que salieron: si faltan los primeros, se dice. */
	get tituloDeSalidas() {
		return this.salidas > this.salieron.length ? `Los ${this.salieron.length} últimos en salir, en orden` : 'Han salido, en este orden';
	}

	vaciar() {
		this.crear();
		this.paso('restringida.vaciar');
	}

	describir() {
		const saliendo = this.enPuerta.filter(p => p.sentido === 'sale').map(p => p.dato.v);
		const fuera = this.salieron.map(d => d.v).join(', ');
		return [
			super.describir(),
			saliendo.length > 0 && `En la puerta de salida: ${saliendo.join(' y ')}.`,
			fuera ? `${this.tituloDeSalidas}: ${fuera}.` : saliendo.length === 0 && 'Todavía no ha salido nadie.'
		].filter(Boolean).join(' ');
	}
}

/** Se entra solo por el final y se sale por los dos lados. */
export class EntradaRestringida extends BicolaRestringida {
	get puertas() {
		return { entra: ['final'], sale: ['frente', 'final'] };
	}

	contarSalida(dato, extremo, marcas) {
		this.paso(`entrada.sale.${extremo}`, { valor: dato }, marcas, { respuesta: extremo === 'frente' ? 0 : 1 });
	}

	/** Quita y compara los dos extremos a la vez, hasta que no coincidan o no queden parejas. */
	capicua() {
		if (this.enOrden.length === 0) {
			this.paso('vacia');
			return;
		}
		this.paso('capicua.inicio');
		while (this.enOrden.length > 1) {
			const a = this.sacar('frente');
			const b = this.sacar('final');
			this.contar('comparaciones');
			const iguales = a.v === b.v;
			this.paso(iguales ? 'capicua.iguales' : 'capicua.no', { a, b }, { comparando: [a, b] });
			this.despedir();
			if (!iguales) {
				return;
			}
		}
		const centro = this.enOrden[0];
		this.paso(centro ? 'capicua.centro' : 'capicua.parejas', { valor: centro }, { encontrado: [centro] });
	}
}

/** Se entra por los dos lados y se sale solo por el frente. */
export class SalidaRestringida extends BicolaRestringida {
	get puertas() {
		return { entra: ['frente', 'final'], sale: ['frente'] };
	}

	contarSalida(dato, _extremo, marcas) {
		this.paso(dato.extremo === 'frente' ? 'salida.sale.pila' : 'salida.sale.cola', { valor: dato }, marcas);
	}
}
