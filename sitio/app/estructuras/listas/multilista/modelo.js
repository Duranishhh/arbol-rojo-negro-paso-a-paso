import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 6;

const alfabeto = (a, b) => a.v.localeCompare(b.v, 'es', { sensitivity: 'base' });

/** El orden de cada lista: negativo si a va antes que b. */
export const ORDEN = {
	nombre: alfabeto,
	// Con la misma edad, va antes quien llegó antes.
	edad: (a, b) => a.edad.v - b.edad.v || a.turno - b.turno
};

const TITULO = { nombre: 'por nombre', edad: 'por edad' };
const LISTAS = ['nombre', 'edad'];

/** «ana» y «ANA» son la misma persona: se guardan como «Ana». */
const comoNombre = escrito => escrito[0].toUpperCase() + escrito.slice(1).toLowerCase();

/**
 * Registros con nombre y edad, enlazados a la vez en dos listas. Hay una cabeza
 * por lista, y cada nodo guarda un enlace por lista.
 */
export class DosOrdenes extends Modelo {
	crear() {
		this.cabeza = { nombre: null, edad: null };
		// Quien está a medio colocar, y en qué listas se sabe ya su sitio.
		this.moviendo = null;
		this.turno = 0;
	}

	/** Los nodos de una lista, siguiendo solo sus enlaces. */
	nodos(lista) {
		const vistos = [];
		for (let n = this.cabeza[lista]; n && !vistos.includes(n); n = n.sig[lista]) {
			vistos.push(n);
		}
		return vistos;
	}

	/** Todos los que hay en memoria, aunque ahora falten en alguna lista. */
	get registros() {
		return [...new Set([...this.nodos('nombre'), ...this.nodos('edad'), ...(this.moviendo ? [this.moviendo.nodo] : [])])];
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ nombre, edad }) {
		const total = this.registros.length;
		if (total >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const nodo = { id: this.id(), v: comoNombre(nombre), edad: this.dato(edad), turno: ++this.turno, sig: { nombre: null, edad: null } };
		this.moviendo = { nodo, nombre: total === 0, edad: total === 0 };
		this.contar('reservas');
		this.paso('insertar.nuevo', { nodo, edad: nodo.edad }, { nuevo: [nodo] });
		if (total === 0) {
			this.estrenar(nodo);
			return;
		}
		const sitio = this.buscarSitio(nodo, 'nombre');
		if (!sitio) {
			this.moviendo = null;
			this.paso('insertar.descarta', { nombre: { texto: nodo.v } });
			return;
		}
		this.enganchar(nodo, 'nombre', sitio);
		this.paso('insertar.falta', { nodo }, { frontera: [nodo] }, { respuesta: 1 });
		this.enganchar(nodo, 'edad', this.buscarSitio(nodo, 'edad'));
		this.moviendo = null;
		this.paso('insertar.fin', { nodo, total: total + 1 }, { nuevo: [nodo] });
	}

	/** El primer registro es a la vez el primero de las dos listas. */
	estrenar(nodo) {
		LISTAS.forEach(lista => { this.cabeza[lista] = nodo; });
		this.contar('enlaces', 2);
		this.moviendo = null;
		this.paso('insertar.unico', { nodo }, { nuevo: [nodo] });
	}

	/** Entre quiénes va el nodo: { a, b }. Nulo si ya hay alguien con su nombre. */
	buscarSitio(nodo, lista) {
		let a = null;
		let b = this.cabeza[lista];
		while (b) {
			this.contar('comparaciones');
			const orden = ORDEN[lista](b, nodo);
			if (orden === 0) {
				this.paso('nombre.repetido', { actual: b }, { error: [b] });
				return null;
			}
			const datos = { nodo, actual: b, edad: nodo.edad, suya: b.edad };
			const marcas = { comparando: [b], frontera: [nodo] };
			const respuesta = { respuesta: orden < 0 ? 0 : 1 };
			if (orden > 0) {
				this.paso(`${lista}.para`, datos, marcas, respuesta);
				break;
			}
			const misma = lista === 'edad' && b.edad.v === nodo.edad.v;
			this.paso(misma ? 'edad.igual' : `${lista}.sigue`, datos, marcas, respuesta);
			a = b;
			b = b.sig[lista];
		}
		if (!b) {
			this.paso(`${lista}.seAcaba`, { nodo, ultimo: a }, { activo: [a], frontera: [nodo] });
		}
		return { a, b };
	}

	/** Dos enlaces: primero el del nodo, que aún no lo señala nadie en esta lista. */
	enganchar(nodo, lista, { a, b }) {
		const datos = { nodo, a, b, lista: TITULO[lista] };
		this.moviendo[lista] = true;
		if (b) {
			nodo.sig[lista] = b;
			this.contar('enlaces');
			this.paso('enganchar.suSiguiente', datos, { nuevo: [nodo], activo: [`${nodo.id}.${lista}`] });
		}
		this.senalar(a, lista, nodo);
		const clave = !a ? 'enganchar.primero' : b ? 'enganchar.enMedio' : 'enganchar.alFinal';
		this.paso(clave, datos, { nuevo: [nodo], activo: [this.enlaceDe(a, lista)] });
	}

	/** Quien va delante, o la cabeza si no hay nadie, pasa a señalar a otro. */
	senalar(a, lista, destino) {
		(a ? a.sig : this.cabeza)[lista] = destino;
		this.contar('enlaces');
	}

	/** Id de la flecha que sale de un nodo, o de la cabeza de la lista. */
	enlaceDe(a, lista) {
		return a ? `${a.id}.${lista}` : `puntero:${TITULO[lista]}`;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ nombre }) {
		const hallado = this.localizar(comoNombre(nombre));
		if (!hallado) {
			return;
		}
		const { nodo, a } = hallado;
		// Sigue dibujándose en su sitio aunque ya no esté en alguna lista.
		this.moviendo = { nodo, nombre: true, edad: true };
		this.desenganchar(nodo, 'nombre', a);
		this.paso('eliminar.falta', { nodo }, { borrar: [nodo] }, { respuesta: 1 });
		this.desenganchar(nodo, 'edad', this.quienLoSenala(nodo));
		this.moviendo = null;
		this.paso('eliminar.fin', { nodo: { texto: nodo.v }, total: this.registros.length });
	}

	/** Busca en la lista por nombre. Devuelve el nodo y el que va delante. */
	localizar(nombre) {
		if (!this.cabeza.nombre) {
			this.paso('vacia');
			return null;
		}
		let a = null;
		for (let n = this.cabeza.nombre; n; n = n.sig.nombre) {
			this.contar('comparaciones');
			const orden = alfabeto(n, { v: nombre });
			if (orden === 0) {
				this.paso('buscar.si', { nodo: n }, { encontrado: [n] });
				return { nodo: n, a };
			}
			if (orden > 0) {
				this.paso('buscar.sePasa', { actual: n, nombre }, { comparando: [n] });
				return null;
			}
			this.paso('buscar.sigue', { actual: n, nombre }, { comparando: [n] });
			a = n;
		}
		this.paso('buscar.no', { nombre });
		return null;
	}

	/** El anterior por edad: saber dónde está un nodo por nombre no lo dice. */
	quienLoSenala(nodo) {
		let a = null;
		for (let n = this.cabeza.edad; n !== nodo; n = n.sig.edad) {
			a = n;
			this.contar('visitas');
			const es = n.sig.edad === nodo;
			this.paso(es ? 'anterior.es' : 'anterior.noEs', { a, nodo, b: n.sig.edad }, { comparando: [a], borrar: [nodo], activo: [`${a.id}.edad`] });
		}
		return a;
	}

	desenganchar(nodo, lista, a) {
		const b = nodo.sig[lista];
		const datos = { nodo, a, b, lista: TITULO[lista] };
		this.senalar(a, lista, b);
		const clave = a && b ? 'quitar.enMedio' : a ? 'quitar.ultimo' : b ? 'quitar.primero' : 'quitar.unico';
		this.paso(clave, datos, { borrar: [nodo], activo: [a && !b ? a : this.enlaceDe(a, lista)] });
	}

	// ---- Cambiar la edad --------------------------------------------------------

	cambiarEdad({ nombre, edad }) {
		const hallado = this.localizar(comoNombre(nombre));
		if (!hallado) {
			return;
		}
		const { nodo } = hallado;
		if (nodo.edad.v === edad) {
			this.paso('cambiar.igual', { nodo, edad }, { encontrado: [nodo] });
			return;
		}
		this.paso('cambiar.empieza', { nodo, vieja: nodo.edad, edad }, { activo: [nodo] }, { respuesta: 0 });
		this.moviendo = { nodo, nombre: true, edad: true };
		this.desenganchar(nodo, 'edad', this.quienLoSenala(nodo));
		const vieja = nodo.edad.v;
		nodo.sig.edad = null;
		nodo.edad = this.dato(edad);
		nodo.turno = ++this.turno;
		this.moviendo.edad = !this.cabeza.edad;
		this.contar('enlaces');
		this.paso('cambiar.dato', { nodo, vieja, edad: nodo.edad }, { activo: [nodo] });
		this.enganchar(nodo, 'edad', this.cabeza.edad ? this.buscarSitio(nodo, 'edad') : { a: null, b: null });
		this.moviendo = null;
		this.paso('cambiar.fin', { nodo, edad: nodo.edad }, { nuevo: [nodo] });
	}

	// ---- Listar -----------------------------------------------------------------

	listar({ orden }) {
		const nodos = this.nodos(orden);
		if (nodos.length === 0) {
			this.paso('vacia');
			return;
		}
		nodos.forEach((n, i) => {
			this.contar('visitas');
			const datos = { actual: n, siguiente: n.sig[orden], lista: TITULO[orden] };
			const marcas = { visitado: nodos.slice(0, i), activo: [n, `${n.id}.${orden}`] };
			this.paso(i === nodos.length - 1 ? 'listar.ultimo' : 'listar.visita', datos, marcas);
		});
		this.paso(`listar.fin.${orden}`, { nombres: nodos.map(n => n.v), total: nodos.length }, { visitado: nodos });
	}

	vaciar() {
		if (!this.cabeza.nombre) {
			this.paso('vacia');
			return;
		}
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		const contar = lista => this.nodos(lista).map(n => `${n.v} (${n.edad.v})`).join(', ') || 'nadie';
		return this.cabeza.nombre || this.cabeza.edad ? `Por nombre: ${contar('nombre')}. Por edad: ${contar('edad')}.` : 'Las dos listas están vacías.';
	}
}
