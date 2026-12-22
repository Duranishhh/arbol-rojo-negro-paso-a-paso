import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO_NODOS = 8;
export const MAXIMO_DENTRO = 7;
const SALIDAS_VISIBLES = 10;

const OTRO = { frente: 'final', final: 'frente' };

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
		return valores.length === 0 ? 'Bicola vacía.' : `Bicola de ${valores.length}, del frente al final: ${valores.join(', ')}.`;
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
		this.paso(`arreglo.entrar.${extremo}${daLaVuelta ? '.vuelta' : ''}`, datos, marcas, daLaVuelta || hayDuda ? { respuesta: 0 } : {});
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
			this.paso(`arreglo.salir.${extremo}.vuelta`, datos, marcas, { respuesta: 0 });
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
			this.frente = nuevo;
			this.final = nuevo;
			this.contar('enlaces', 2);
			this.fuera = null;
			this.paso('lista.entrar.unico', { valor: nuevo }, { nuevo: [nuevo] });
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
			this[extremo] = vecino;
			this.contar('enlaces');
			this.paso(`lista.salir.${extremo}.puntero`, { valor: nodo, vecino }, { borrar: [nodo], activo: [vecino] }, extremo === 'final' ? { respuesta: 0 } : {});
			vecino[HACIA_FUERA[extremo]] = null;
			this.contar('enlaces');
			this.paso(`lista.salir.${extremo}.suelta`, { valor: nodo, vecino }, { borrar: [nodo], activo: [vecino] });
		}
		else {
			this.frente = null;
			this.final = null;
			this.contar('enlaces', 2);
			this.paso('lista.salir.unico', { valor: nodo }, { borrar: [nodo] });
		}
		this.fuera = null;
		this.paso('lista.salir.libera', { valor: { texto: nodo.v } });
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
 */
class BicolaRestringida extends Bicola {
	crear() {
		this.enOrden = [];
		this.enPuerta = [];
		this.salieron = [];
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
		this.contar('movimientos');
		this.paso(vecino ? `restringida.entrar.${extremo}` : 'restringida.entrar.unico', { valor: nuevo, extremo, vecino }, { nuevo: [nuevo], activo: [`entra.${extremo}`] });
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
		const [primero, ultimo] = [this.enOrden[0], this.enOrden.at(-1)];
		const dato = this.sacar(extremo);
		// Si solo queda uno, o valen lo mismo, no hay nada que adivinar.
		const respuesta = extremo === 'frente' ? 0 : 1;
		this.paso(this.claveAlSalir(dato, extremo), { valor: dato, primero, ultimo }, { borrar: [dato], activo: [`sale.${extremo}`] }, primero.v !== ultimo.v ? { respuesta } : {});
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
		this.salieron = [...this.salieron, ...this.enPuerta.map(p => p.dato)].slice(-SALIDAS_VISIBLES);
		this.enPuerta = [];
	}

	vaciar() {
		this.crear();
		this.paso('restringida.vaciar');
	}

	describir() {
		const salidas = this.salieron.map(d => d.v);
		return `${super.describir()} ${salidas.length ? `Han salido, en este orden: ${salidas.join(', ')}.` : 'No ha salido nadie.'}`;
	}
}

/** Se entra solo por el final y se sale por los dos lados. */
export class EntradaRestringida extends BicolaRestringida {
	get puertas() {
		return { entra: ['final'], sale: ['frente', 'final'] };
	}

	claveAlSalir(dato, extremo) {
		return this.enOrden.length === 0 ? 'restringida.sale.unico' : `entrada.sale.${extremo}`;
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

	claveAlSalir(dato) {
		if (this.enOrden.length === 0) {
			return 'restringida.sale.unico';
		}
		return dato.extremo === 'frente' ? 'salida.sale.pila' : 'salida.sale.cola';
	}
}
