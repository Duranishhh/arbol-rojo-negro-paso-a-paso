import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 12;

const NUMEROS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];

/** Lo que tienen en común las tres: unos nodos en círculo y otro que entra o sale. */
class Anillo extends Modelo {
	crear() {
		this.tamano = 0;
		// Quién está sentado dónde. Solo es para el dibujo: girar no mueve a nadie.
		this.circulo = [];
		// El nodo que está fuera del círculo, y el sitio junto al que espera.
		this.suelto = null;
		// Los que han ido saliendo en el juego de Josefo, por orden.
		this.salidos = [];
		// Por dónde va la operación en curso.
		this.actual = null;
		this.anterior = null;
		this.turno = null;
		// El nodo que ya está en el anillo, pero aún no se ha dicho si es el primero o el último.
		this.porDecidir = null;
	}

	/** Del primero al último, siguiendo los enlaces de verdad. */
	get nodos() {
		const lista = [];
		for (let n = this.primero; n && n !== this.centinela && !lista.includes(n); n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	lleno() {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return true;
		}
		return false;
	}

	/** Crea un nodo y lo deja esperando fuera, en el hueco que hay antes de ese sitio. */
	reservar(nodo, sitio) {
		this.suelto = { nodo, sitio };
		this.contar('reservas');
		this.paso('insertar.nuevo', { valor: nodo }, { nuevo: [nodo] });
		return nodo;
	}

	/** El nodo que esperaba fuera se sienta. */
	sentar() {
		this.circulo.splice(this.suelto.sitio, 0, this.suelto.nodo);
		this.suelto = null;
		this.tamano++;
	}

	/** Se libera un nodo al que ya no señala nadie y se cierra su hueco. */
	liberar(n) {
		this.circulo = this.circulo.filter(x => x !== n);
		this.suelto = null;
		this.paso('eliminar.fin', { nodo: { texto: n.v }, tamano: this.tamano });
	}
}

// ---- Los enlaces dobles, que son iguales con centinela y sin él ----------------

/** Mete un nodo entre dos vecinos: cuatro enlaces, primero los del nodo nuevo. */
function entrelazar(m, nuevo, a, b) {
	nuevo.ant = a;
	m.contar('enlaces');
	m.paso('cuatro.suAnterior', { valor: nuevo, a }, { nuevo: [nuevo], activo: [`${nuevo.id}.ant`] });
	nuevo.sig = b;
	m.contar('enlaces');
	m.paso('cuatro.suSiguiente', { valor: nuevo, b }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
	b.ant = nuevo;
	m.contar('enlaces');
	m.paso('cuatro.vecinoDerecho', { valor: nuevo, b }, { nuevo: [nuevo], activo: [`${b.id}.ant`] });
	a.sig = nuevo;
	m.contar('enlaces');
	m.sentar();
	m.paso('cuatro.vecinoIzquierdo', { valor: nuevo, a }, { nuevo: [nuevo], activo: [`${a.id}.sig`] });
}

/** Une a los dos vecinos de un nodo, que se queda fuera. */
function desenlazar(m, n) {
	const { ant: a, sig: b } = n;
	m.suelto = { nodo: n };
	a.sig = b;
	m.tamano--;
	m.contar('enlaces');
	m.paso('eliminar.saltaDerecha', { nodo: n, a, b: elMismo(a, b) }, { borrar: [n], activo: [`${a.id}.sig`] });
	b.ant = a;
	m.contar('enlaces');
	m.paso('eliminar.saltaIzquierda', { nodo: n, b, a: elMismo(b, a) }, { borrar: [n], activo: [`${b.id}.ant`] });
}

/** Cómo se nombra el destino de un enlace cuando puede ser su propio origen. */
const elMismo = (origen, destino) => (origen === destino ? { texto: 'él mismo', id: destino.id } : destino);

// ---- Con un solo puntero: simple y doble ----------------------------------------

class ConPuntero extends Anillo {
	insertarInicio({ valor }) {
		this.insertar(valor, true);
	}

	insertarFinal({ valor }) {
		this.insertar(valor, false);
	}

	/** Al inicio y al final se entra por el mismo hueco: entre el último y el primero. */
	insertar(valor, alInicio) {
		if (this.lleno()) {
			return;
		}
		const [a, b] = [this.ultimo, this.primero];
		const sitio = !a ? 0 : alInicio ? this.circulo.indexOf(b) : this.circulo.indexOf(a) + 1;
		const nuevo = this.reservar(this.nodoNuevo(valor), sitio);
		if (!a) {
			this.inaugurar(nuevo);
			return;
		}
		this.porDecidir = nuevo;
		this.enganchar(nuevo, a, b);
		this.porDecidir = null;
		this.decidirPuntero(nuevo, a, b, alInicio);
	}

	/** Primer nodo de una lista vacía: el anillo más pequeño posible. */
	inaugurar(nuevo) {
		nuevo.sig = nuevo;
		if ('ant' in nuevo) {
			nuevo.ant = nuevo;
		}
		this.contar('enlaces', 'ant' in nuevo ? 2 : 1);
		this.paso('ant' in nuevo ? 'insertar.aSiMismoDoble' : 'insertar.aSiMismo', { valor: nuevo }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`, `${nuevo.id}.ant`] }, { respuesta: 1 });
		this.ponerPuntero(nuevo);
		this.sentar();
		this.paso('insertar.unico', { valor: nuevo, puntero: this.puntero }, { nuevo: [nuevo] });
	}

	/** Lo único que distingue al inicio del final es si el puntero se mueve. */
	decidirPuntero(nuevo, a, b, alInicio) {
		const mueve = alInicio === (this.puntero === 'primero');
		const datos = { valor: nuevo, a, b, puntero: this.puntero, meta: alInicio ? 'primero' : 'último' };
		if (mueve) {
			this.ponerPuntero(nuevo);
			this.contar('saltos');
			this.paso('insertar.mueve', datos, { nuevo: [nuevo] }, { respuesta: 0 });
			return;
		}
		const quien = this.puntero === 'primero' ? b : a;
		this.paso('insertar.noMueve', { ...datos, quien, lado: alInicio ? 'siguiente' : 'anterior' }, { nuevo: [nuevo] }, { respuesta: 1 });
	}

	// ---- Buscar y quitar ------------------------------------------------------

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { valor: n, pasos: this.cuenta.comparaciones }, { encontrado: [n] });
		}
		this.actual = null;
	}

	/** Compara dando una vuelta como mucho. La señal de parar es volver al primero. */
	localizar(valor, conAnterior = false) {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return null;
		}
		const { primero } = this;
		let n = primero;
		this.anterior = conAnterior ? this.ultimo : null;
		do {
			this.actual = n;
			const igual = n.v === valor;
			this.contar('comparaciones');
			this.paso(igual ? 'buscar.igual' : 'buscar.distinto', { valor, actual: n }, { comparando: [n] });
			if (igual) {
				return n;
			}
			this.anterior = conAnterior ? n : null;
			n = n.sig;
		} while (n !== primero);
		this.actual = primero;
		this.anterior = null;
		this.paso('buscar.vuelta', { valor, primero }, { activo: [primero] });
		this.actual = null;
		return null;
	}

	/** El único nodo se señala a sí mismo; sin él no queda anillo. */
	clausurar(n) {
		this.actual = null;
		this.paso('eliminar.solo', { nodo: n }, { borrar: [n] });
		this.circulo = [];
		this.tamano = 0;
		this.ponerPuntero(null);
		this.paso('eliminar.unico', { nodo: { texto: n.v }, puntero: this.puntero });
	}

	// ---- Dar vueltas ----------------------------------------------------------

	/** Visita a todos por uno de los enlaces y para al volver al punto de partida. */
	darLaVuelta(inicio, campo) {
		const vistos = [];
		const sentido = campo === 'sig' ? 'siguiente' : 'anterior';
		let n = inicio;
		do {
			this.actual = n;
			this.contar('visitas');
			if (vistos.length === 0) {
				this.paso('recorrer.empieza', { inicio, sentido }, { activo: [n] });
			}
			else {
				this.paso('recorrer.visita', { antes: vistos.at(-1), actual: n, inicio, sentido }, { visitado: vistos, activo: [n] }, { respuesta: 0 });
			}
			vistos.push(n);
			n = n[campo];
		} while (n !== inicio);
		this.actual = inicio;
		this.paso('recorrer.vuelta', { antes: vistos.at(-1), inicio, sentido, valores: vistos.map(x => x.v) }, { visitado: vistos }, vistos.length > 1 ? { respuesta: 1 } : {});
		this.actual = null;
	}

	/** Mueve el puntero varios nodos. El anillo no cambia en nada. */
	moverPuntero(veces, campo) {
		if (this.tamano < 2) {
			this.paso(this.tamano ? 'girar.solo' : 'vacia', { puntero: this.puntero, primero: this.primero });
			return;
		}
		for (let i = 0; i < veces; i++) {
			this.ponerPuntero((this.puntero === 'primero' ? this.primero : this.ultimo)[campo]);
			this.contar('saltos');
			this.paso(campo === 'sig' ? 'girar.avanza' : 'girar.retrocede', { primero: this.primero, ultimo: this.ultimo }, { activo: [this.primero] });
		}
		this.paso('girar.fin', { primero: this.primero, valores: this.nodos.map(n => n.v) });
	}

	// ---- El problema de Josefo ------------------------------------------------

	/** Se cuenta de «salto» en «salto» y quien cierra la cuenta sale, hasta que queda uno. */
	josefo({ salto }) {
		if (this.tamano < 2) {
			this.paso(this.tamano ? 'josefo.trivial' : 'vacia', { puntero: this.puntero, primero: this.primero });
			return;
		}
		this.paso('josefo.inicio', { salto: NUMEROS[salto], primero: this.primero }, { activo: [this.primero] });
		let anterior = this.ultimo;
		while (this.tamano > 1) {
			anterior = this.salidos.length === 0 ? this.contarDespacio(anterior, salto) : this.contarDeGolpe(anterior, salto);
			this.sacar(anterior);
		}
		this.turno = null;
		this.paso('josefo.fin', { queda: this.primero, salidos: this.salidos.map(n => n.v) }, { encontrado: [this.primero] });
		this.circulo = [this.primero];
		this.salidos = [];
	}

	/** La primera ronda se cuenta en voz alta, uno a uno. */
	contarDespacio(anterior, salto) {
		for (let i = 1; i <= salto; i++) {
			this.turno = { nodo: anterior.sig, numero: NUMEROS[i] };
			this.contar('visitas');
			if (i === salto) {
				this.paso('josefo.toca', { quien: anterior.sig, salto: NUMEROS[salto] }, { borrar: [anterior.sig] });
				return anterior;
			}
			anterior = anterior.sig;
			this.paso('josefo.cuenta', { quien: anterior, numero: NUMEROS[i], salto: NUMEROS[salto] }, { activo: [anterior] });
		}
	}

	/** Las demás rondas son iguales: se cuentan enteras en un solo paso. */
	contarDeGolpe(anterior, salto) {
		const desde = anterior.sig;
		const contados = [];
		for (let i = 1; i < salto; i++) {
			anterior = anterior.sig;
			contados.push(anterior);
		}
		this.contar('visitas', salto);
		const quien = anterior.sig;
		this.turno = { nodo: quien, numero: NUMEROS[salto] };
		// Contando hasta uno sale el mismo que empieza: no hay nada que adivinar.
		const { datos, extra } = salto > 1 ? this.preguntarQuienSale(quien, anterior) : { datos: {}, extra: {} };
		this.paso('josefo.ronda', { desde, salto: NUMEROS[salto], quien, sale: { texto: this.salidos.at(-1).v }, ...datos }, { visitado: contados.filter(n => n !== quien), borrar: [quien] }, extra);
		return anterior;
	}

	/** Las respuestas falsas son los errores típicos: contar uno de más o uno de menos. */
	preguntarQuienSale(quien, anterior) {
		const valores = [...new Set([quien.v, anterior.v, quien.sig.v])].sort((x, y) => x - y);
		const datos = Object.fromEntries(valores.map((v, i) => [`opcion${i}`, v]));
		const respuesta = { correcta: valores.indexOf(quien.v), opciones: valores.map((_, i) => `{opcion${i}}`) };
		return { datos, extra: valores.length > 1 ? { respuesta } : {} };
	}

	/** Sale el siguiente de «a»: su sitio queda vacío y los vecinos se unen. */
	sacar(a) {
		const quien = a.sig;
		const b = quien.sig;
		this.unir(a, b);
		this.salidos.push(quien);
		this.tamano--;
		this.turno = null;
		const teniaElPuntero = quien === (this.puntero === 'primero' ? this.primero : this.ultimo);
		const clave = a === b ? 'josefo.saleYQuedaUno' : 'ant' in a ? 'josefo.saleDoble' : 'josefo.sale';
		this.paso(clave, { quien, a, b }, { activo: [`${a.id}.sig`, `${b.id}.ant`] });
		if (teniaElPuntero) {
			const destino = this.puntero === 'primero' ? b : a;
			this.ponerPuntero(destino);
			this.contar('saltos');
			this.paso('josefo.mudaPuntero', { quien, destino, puntero: this.puntero }, { activo: [destino] });
		}
	}

	vaciar() {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		this.crear();
		this.paso('vaciar', { puntero: this.puntero });
	}

	describir() {
		const n = this.nodos;
		return n.length === 0 ? 'Lista circular vacía: el puntero es nulo.' : `Anillo de ${n.length}, desde el primero: ${n.map(x => x.v).join(', ')}, y vuelta a ${n[0].v}.`;
	}
}

/** Un enlace por nodo y un puntero al último, desde el que también se llega al primero. */
export class CircularSimple extends ConPuntero {
	crear() {
		super.crear();
		this.ultimo = null;
	}

	get puntero() { return 'último'; }
	get primero() { return this.ultimo && this.ultimo.sig; }

	ponerPuntero(n) { this.ultimo = n; }

	nodoNuevo(valor) {
		return { id: this.id(), v: valor, sig: null };
	}

	enganchar(nuevo, a, b) {
		nuevo.sig = b;
		this.contar('enlaces');
		this.paso(a === b ? 'insertar.suSiguienteUnico' : 'insertar.suSiguiente', { valor: nuevo, a, b }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] });
		a.sig = nuevo;
		this.contar('enlaces');
		this.sentar();
		this.paso(a === b ? 'insertar.abreLazo' : 'insertar.cierra', { valor: nuevo, a, b }, { nuevo: [nuevo], activo: [`${a.id}.sig`] });
	}

	unir(a, b) {
		a.sig = b;
		this.contar('enlaces');
	}

	eliminar({ valor }) {
		if (this.tamano > 0) {
			this.actual = this.primero;
			this.anterior = this.ultimo;
			this.paso('eliminar.dosPunteros', { primero: this.primero, ultimo: this.ultimo });
		}
		if (this.localizar(valor, true)) {
			this.quitarTras(this.anterior);
		}
	}

	eliminarInicio() {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		if (this.tamano > 1) {
			this.paso('eliminar.inicioDirecto', { primero: this.primero, ultimo: this.ultimo }, { borrar: [this.primero], activo: [this.ultimo] });
		}
		this.quitarTras(this.ultimo);
	}

	/** Tener el último no basta: hay que cambiar el enlace del que va delante de él. */
	eliminarFinal() {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		let n = this.primero;
		if (this.tamano > 1) {
			this.paso('eliminar.faltaPenultimo', { ultimo: this.ultimo }, { borrar: [this.ultimo] }, { respuesta: 1 });
			while (n.sig !== this.ultimo) {
				this.actual = n;
				this.contar('visitas');
				this.paso('eliminar.avanza', { actual: n, sig: n.sig, ultimo: this.ultimo }, { activo: [n], borrar: [this.ultimo] });
				n = n.sig;
			}
			this.actual = n;
			this.contar('visitas');
			this.paso('eliminar.penultimo', { actual: n, ultimo: this.ultimo }, { activo: [n], borrar: [this.ultimo] });
		}
		this.quitarTras(n);
	}

	/** Quita el nodo que va detrás de «a». */
	quitarTras(a) {
		const n = a.sig;
		if (n === a) {
			this.anterior = null;
			this.clausurar(n);
			return;
		}
		this.actual = null;
		this.anterior = null;
		this.suelto = { nodo: n };
		a.sig = n.sig;
		this.tamano--;
		this.contar('enlaces');
		this.paso('eliminar.salta', { nodo: n, a, b: elMismo(a, n.sig) }, { borrar: [n], activo: [`${a.id}.sig`] });
		if (n === this.ultimo) {
			this.ultimo = a;
			this.contar('saltos');
			this.paso('eliminar.mudaPuntero', { nodo: n, destino: a, puntero: 'último' }, { borrar: [n], activo: [a] });
		}
		this.liberar(n);
	}

	recorrer({ parada }) {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		if (parada === 'nulo') {
			this.esperarUnNulo();
			return;
		}
		this.darLaVuelta(this.primero, 'sig');
	}

	/** El error clásico: recorrer como si hubiera un final. Se corta a la segunda vuelta. */
	esperarUnNulo() {
		const todos = this.nodos;
		todos.forEach((n, i) => {
			this.actual = n;
			this.contar('visitas');
			this.paso('sinFin.visita', { actual: n }, { visitado: todos.slice(0, i), activo: [n] });
		});
		this.actual = todos[0];
		this.contar('visitas');
		this.paso('sinFin.repite', { ultimo: this.ultimo, primero: this.primero }, { visitado: todos.slice(1), error: [todos[0]] }, { respuesta: 1 });
		this.contar('visitas', todos.length);
		this.paso('sinFin.corta', { visitas: this.cuenta.visitas, tamano: this.tamano }, { error: todos });
		this.actual = null;
	}

	girar({ veces }) {
		this.moverPuntero(veces, 'sig');
	}
}

/** Dos enlaces por nodo. Basta un puntero al primero: el último es su anterior. */
export class CircularDoble extends ConPuntero {
	crear() {
		super.crear();
		this.primero = null;
	}

	get puntero() { return 'primero'; }
	get ultimo() { return this.primero && this.primero.ant; }

	ponerPuntero(n) { this.primero = n; }

	nodoNuevo(valor) {
		return { id: this.id(), v: valor, ant: null, sig: null };
	}

	enganchar(nuevo, a, b) {
		entrelazar(this, nuevo, a, b);
	}

	unir(a, b) {
		a.sig = b;
		b.ant = a;
		this.contar('enlaces', 2);
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.quitar(n);
		}
	}

	eliminarInicio() {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		if (this.tamano > 1) {
			this.paso('eliminar.primeroDirecto', { primero: this.primero }, { borrar: [this.primero] });
		}
		this.quitar(this.primero);
	}

	eliminarFinal() {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		if (this.tamano > 1) {
			this.paso('eliminar.ultimoDirecto', { primero: this.primero, ultimo: this.ultimo }, { borrar: [this.ultimo], activo: [`${this.primero.id}.ant`] });
		}
		this.quitar(this.ultimo);
	}

	quitar(n) {
		if (n.sig === n) {
			this.clausurar(n);
			return;
		}
		this.actual = null;
		desenlazar(this, n);
		if (n === this.primero) {
			this.primero = n.sig;
			this.contar('saltos');
			this.paso('eliminar.mudaPuntero', { nodo: n, destino: n.sig, puntero: 'primero' }, { borrar: [n], activo: [n.sig] });
		}
		this.liberar(n);
	}

	recorrer({ sentido }) {
		if (this.tamano === 0) {
			this.paso('vacia', { puntero: this.puntero });
			return;
		}
		this.darLaVuelta(sentido === 'adelante' ? this.primero : this.ultimo, sentido === 'adelante' ? 'sig' : 'ant');
	}

	girar({ veces, sentido }) {
		this.moverPuntero(veces, sentido === 'adelante' ? 'sig' : 'ant');
	}
}

// ---- Con centinela --------------------------------------------------------------

/**
 * Doble con un nodo de más que nunca se quita y no guarda ningún dato. Con él el
 * anillo no se queda vacío jamás, así que no hay casos especiales.
 */
export class CircularCentinela extends Anillo {
	crear() {
		super.crear();
		const c = { id: this.id('c'), v: 'el centinela', ant: null, sig: null };
		c.ant = c;
		c.sig = c;
		this.centinela = c;
		this.circulo = [c];
		// El valor que se guarda en el centinela mientras se busca.
		this.clave = null;
	}

	get primero() { return this.centinela.sig; }
	get ultimo() { return this.centinela.ant; }

	insertarInicio({ valor }) {
		if (!this.lleno()) {
			const nuevo = this.reservar({ id: this.id(), v: valor, ant: null, sig: null }, 1);
			entrelazar(this, nuevo, this.centinela, this.centinela.sig);
		}
	}

	insertarFinal({ valor }) {
		if (!this.lleno()) {
			const nuevo = this.reservar({ id: this.id(), v: valor, ant: null, sig: null }, this.circulo.length);
			entrelazar(this, nuevo, this.centinela.ant, this.centinela);
		}
	}

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { valor: n, pasos: this.cuenta.comparaciones }, { encontrado: [n] });
		}
		this.actual = null;
		this.clave = null;
	}

	/** Con el valor puesto en el centinela, la búsqueda siempre acaba encontrándolo. */
	localizar(valor) {
		this.clave = valor;
		this.paso('centinela.clave', { valor }, { activo: [this.centinela] });
		for (let n = this.centinela.sig; ; n = n.sig) {
			this.actual = n;
			this.contar('comparaciones');
			if (n === this.centinela) {
				this.paso('centinela.tope', { valor }, { comparando: [n] }, { respuesta: 1 });
				return null;
			}
			this.paso(n.v === valor ? 'buscar.igual' : 'buscar.distinto', { valor, actual: n }, { comparando: [n] });
			if (n.v === valor) {
				return n;
			}
		}
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		this.actual = null;
		this.clave = null;
		if (n) {
			desenlazar(this, n);
			this.liberar(n);
		}
	}

	eliminarInicio() {
		this.quitarExtremo('primero', 'siguiente');
	}

	eliminarFinal() {
		this.quitarExtremo('ultimo', 'anterior');
	}

	quitarExtremo(cual, lado) {
		const n = this[cual];
		if (n === this.centinela) {
			this.paso('centinela.vacia', {}, { activo: [n] });
			return;
		}
		this.paso('centinela.extremo', { nodo: n, extremo: cual === 'primero' ? 'primero' : 'último', lado }, { borrar: [n] });
		desenlazar(this, n);
		this.liberar(n);
	}

	recorrer({ sentido }) {
		const campo = sentido === 'adelante' ? 'sig' : 'ant';
		const vistos = [];
		for (let n = this.centinela[campo]; n !== this.centinela; n = n[campo]) {
			this.actual = n;
			this.contar('visitas');
			this.paso('centinela.visita', { actual: n, lado: campo === 'sig' ? 'siguiente' : 'anterior' }, { visitado: vistos, activo: [n] });
			vistos.push(n);
		}
		this.actual = this.centinela;
		this.paso(vistos.length ? 'centinela.vuelta' : 'centinela.vacia', { valores: vistos.map(n => n.v) }, { visitado: vistos, activo: [this.centinela] });
		this.actual = null;
	}

	vaciar() {
		const c = this.centinela;
		if (this.tamano === 0) {
			this.paso('centinela.vacia', {}, { activo: [c] });
			return;
		}
		c.sig = c;
		c.ant = c;
		this.circulo = [c];
		this.tamano = 0;
		this.paso('centinela.vaciar', {}, { activo: [c] });
	}

	describir() {
		const n = this.nodos;
		return n.length === 0 ? 'Lista vacía: el centinela se señala a sí mismo.' : `Desde el centinela: ${n.map(x => x.v).join(', ')}, y vuelta al centinela.`;
	}
}
