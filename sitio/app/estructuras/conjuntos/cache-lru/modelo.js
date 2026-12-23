import { Modelo } from '../../../nucleo/modelo.js';

/** Datos del almacén lento: a cada clave le corresponde siempre el mismo. */
export const NOMBRES = ['Ana', 'Leo', 'Eva', 'Luz', 'Hugo', 'Noa', 'Sara', 'Iker', 'Olga', 'Teo', 'Vera', 'Juan'];

/**
 * Una caché guarda unas pocas parejas de clave y dato. Aquí está lo que es igual
 * en todas: la tabla que lleva de una clave a su entrada y la cuenta de aciertos.
 *
 * Cada variante decide qué cambia al usar una entrada (usar), a quién se olvida
 * cuando no cabe nadie más (expulsar) y dónde entra la nueva (anadir).
 */
export class Cache extends Modelo {
	crear({ capacidad = 4 } = {}) {
		this.tabla = Array(capacidad).fill(null);
		this.aciertos = 0;
		this.fallos = 0;
		// Lo que se está pidiendo ahora mismo.
		this.peticion = null;
	}

	consultar({ clave }) {
		this.peticion = { ...this.dato(clave), texto: `Consultar ${clave}` };
		const entrada = this.localizar(clave);
		if (entrada) {
			this.aciertos++;
			this.contarAcierto(entrada);
			this.usar(entrada);
		}
		else {
			this.fallos++;
			this.paso('consultar.fallo', { clave }, { descartado: [this.peticion] });
		}
		this.peticion = null;
	}

	contarAcierto(entrada) {
		this.paso('consultar.acierto', { x: entrada, dato: entrada.valor }, { encontrado: [entrada] });
	}

	/** Guarda la pareja. Devuelve la clave que ha habido que olvidar, si la hay. */
	guardar({ clave, valor }) {
		this.peticion = { ...this.dato(clave), texto: `Guardar ${clave}: ${valor}` };
		const entrada = this.localizar(clave);
		let olvidada = null;
		if (entrada) {
			this.cambiarDato(entrada, valor);
			this.usar(entrada);
		}
		else {
			olvidada = this.hacerSitio(clave);
			this.anadir(clave, valor);
		}
		this.peticion = null;
		return olvidada;
	}

	cambiarDato(entrada, valor) {
		const viejo = { texto: entrada.valor.v };
		entrada.valor = this.dato(valor);
		this.paso('guardar.existe', { x: entrada, viejo, nuevo: entrada.valor }, { nuevo: [entrada.valor] }, this.llena() ? { respuesta: 1 } : {});
	}

	hacerSitio(clave) {
		const datos = { clave, n: this.claves().length, capacidad: this.tabla.length };
		if (!this.llena()) {
			this.paso('guardar.hayHueco', datos, { activo: [this.peticion] });
			return null;
		}
		this.paso('guardar.llena', datos, { activo: [this.peticion] });
		return this.expulsar();
	}

	/** Consulta varias claves seguidas; la que falta se trae del almacén lento y se guarda. */
	pedir({ claves }) {
		const antes = this.aciertos;
		for (const clave of claves) {
			const estaba = Boolean(this.localizar(clave));
			const olvidada = this.enSilencio(() => this.pedirUna(clave));
			this.contarPeticion(this.localizar(clave), estaba, olvidada);
		}
		const aciertos = this.aciertos - antes;
		this.paso('pedir.fin', { n: claves.length, aciertos, fallos: claves.length - aciertos });
	}

	pedirUna(clave) {
		const estaba = Boolean(this.localizar(clave));
		this.consultar({ clave });
		return estaba ? null : this.guardar({ clave, valor: NOMBRES[clave % NOMBRES.length] });
	}

	contarPeticion(x, estaba, olvidada) {
		if (estaba) {
			this.paso(`${this.nombre()}.pide`, { x }, { encontrado: [x] });
		}
		else if (olvidada === null) {
			this.paso('pedir.entra', { x }, { nuevo: [x] });
		}
		else {
			this.paso('pedir.expulsa', { x, olvidada }, { nuevo: [x] });
		}
	}

	enSilencio(hacer) {
		const { grabador } = this;
		this.grabador = null;
		try {
			return hacer();
		}
		finally {
			this.grabador = grabador;
		}
	}

	vaciar() {
		this.crear({ capacidad: this.tabla.length });
		this.paso('vaciar');
	}

	// ---- La tabla ---------------------------------------------------------------

	localizar(clave) {
		return this.tabla.find(t => t?.v === clave)?.entrada;
	}

	/** Anota la entrada en un hueco de la tabla y devuelve cuál. */
	anotar(entrada) {
		const i = this.tabla.indexOf(null);
		this.tabla[i] = { id: this.id('t'), v: entrada.v, entrada };
		return i;
	}

	borrarDeTabla(clave) {
		const i = this.tabla.findIndex(t => t?.v === clave);
		this.tabla[i] = null;
		return i;
	}

	llena() {
		return this.claves().length === this.tabla.length;
	}

	claves() {
		return this.entradas().map(e => e.v);
	}

	describir() {
		const entradas = this.entradas();
		const cuenta = `Aciertos: ${this.aciertos}. Fallos: ${this.fallos}.`;
		if (entradas.length === 0) {
			return `Caché vacía. ${cuenta}`;
		}
		return `Entradas en la caché: ${entradas.length} de ${this.tabla.length}. ${this.describirEntradas(entradas)} ${cuenta}`;
	}
}

/**
 * Las entradas forman una lista doble entre dos nodos fijos, inicio y fin. Como
 * toda entrada tiene vecinos a los dos lados, no hay casos especiales.
 */
class CacheEnLista extends Cache {
	crear(parametros) {
		super.crear(parametros);
		this.inicio = { id: this.id(), v: 'inicio', ant: null, sig: null };
		this.fin = { id: this.id(), v: 'fin', ant: this.inicio, sig: null };
		this.inicio.sig = this.fin;
		this.turno = 0;
		// A mitad de una operación: lo que se ve en la fila y la entrada que está fuera de ella.
		this.visibles = null;
		this.suelta = null;
	}

	entradas() {
		const lista = [];
		for (let e = this.inicio.sig; e && e !== this.fin && !lista.includes(e); e = e.sig) {
			lista.push(e);
		}
		return lista;
	}

	enlazar(origen, campo, destino) {
		origen[campo] = destino;
		this.contar('enlaces');
		return `${origen.id}.${campo}`;
	}

	/** Sus dos vecinas pasan a señalarse entre ellas. motivo: 'mover' o 'expulsar'. */
	desenganchar(x, motivo) {
		const { ant: a, sig: b } = x;
		const estado = motivo === 'expulsar' ? 'borrar' : 'encontrado';
		this.visibles = this.entradas();
		const salta = this.enlazar(a, 'sig', b);
		this.paso(`${motivo}.salta`, { x, a, b }, { [estado]: [x], activo: [salta] }, motivo === 'mover' ? { respuesta: 0 } : {});
		const vuelta = this.enlazar(b, 'ant', a);
		this.paso(`${motivo}.vuelta`, { x, a, b }, { [estado]: [x], activo: [vuelta] });
	}

	/** Pone la entrada la primera. Antes sus propios enlaces y después los de sus vecinas. */
	ponerPrimera(x, motivo) {
		const { inicio } = this;
		const b = inicio.sig;
		const estado = motivo === 'nueva' ? 'nuevo' : 'encontrado';
		this.visibles = this.entradas();
		this.suelta = x;
		const contar = (clave, enlace, extra) => this.paso(clave, { x, b }, { [estado]: [x], activo: [enlace] }, extra);
		contar(`${motivo}.anterior`, this.enlazar(x, 'ant', inicio), motivo === 'nueva' && this.visibles.length > 0 ? { respuesta: 0 } : {});
		contar('enlazar.siguiente', this.enlazar(x, 'sig', b));
		contar('enlazar.vecina', this.enlazar(b, 'ant', x));
		const ultimo = this.enlazar(inicio, 'sig', x);
		this.visibles = null;
		this.suelta = null;
		contar('enlazar.inicio', ultimo);
	}

	expulsar() {
		const x = this.fin.ant;
		this.paso(`${this.nombre()}.elige`, { x }, { borrar: [x] }, this.preguntaElige(x));
		this.desenganchar(x, 'expulsar');
		const i = this.borrarDeTabla(x.v);
		this.paso('expulsar.tabla', { x }, { borrar: [x], activo: [`t[${i}]`] }, { respuesta: 0 });
		this.visibles = null;
		return x.v;
	}

	/** La primera, la segunda y la última de la lista. Con una sola entrada no hay nada que elegir. */
	preguntaElige(x) {
		const lista = this.claves();
		if (lista.length < 2) {
			return {};
		}
		const opciones = [...new Set([lista[0], lista[1], x.v])];
		return { respuesta: { correcta: opciones.indexOf(x.v), opciones: opciones.map(String) } };
	}

	anadir(clave, valor) {
		const x = { id: this.id(), v: clave, valor: this.dato(valor), ant: null, sig: null, turno: ++this.turno, desde: this.peticion.id };
		this.visibles = this.entradas();
		this.suelta = x;
		this.paso('nueva.crea', { x, dato: x.valor }, { nuevo: [x] });
		this.ponerPrimera(x, 'nueva');
		const i = this.anotar(x);
		this.paso('nueva.tabla', { x, n: this.claves().length, capacidad: this.tabla.length }, { nuevo: [x], activo: [`t[${i}]`] });
	}
}

/** LRU: lo que se usa pasa al principio, así que al final queda lo más olvidado. */
export class CacheLru extends CacheEnLista {
	nombre() {
		return 'lru';
	}

	rotulos() {
		return ['usada hace menos', 'usada hace más'];
	}

	usar(x) {
		x.turno = ++this.turno;
		if (this.inicio.sig === x) {
			this.paso('lru.yaPrimera', { x }, { encontrado: [x] });
			return;
		}
		this.desenganchar(x, 'mover');
		this.ponerPrimera(x, 'mover');
	}

	describirEntradas(entradas) {
		return `De la usada hace menos a la usada hace más: ${entradas.map(e => `${e.v} ${e.valor.v}`).join(', ')}.`;
	}
}

/** FIFO: usar una entrada no la mueve; se va siempre la que llegó antes. */
export class CacheFifo extends CacheEnLista {
	nombre() {
		return 'fifo';
	}

	rotulos() {
		return ['última en llegar', 'primera en llegar'];
	}

	usar(x) {
		const yaPrimera = this.inicio.sig === x;
		this.paso('fifo.quieta', { x }, { encontrado: [x] }, yaPrimera ? {} : { respuesta: 1 });
	}

	describirEntradas(entradas) {
		return `De la última en llegar a la primera: ${entradas.map(e => `${e.v} ${e.valor.v}`).join(', ')}.`;
	}
}
