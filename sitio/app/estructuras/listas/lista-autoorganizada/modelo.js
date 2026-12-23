import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 7;
const BUSQUEDAS_A_LA_VISTA = 12;

/**
 * Lista que se reordena cada vez que se encuentra un valor. Todo es común menos
 * recolocar(), que es la regla: cada variante decide a dónde va el encontrado.
 */
class ListaAutoorganizada extends Modelo {
	crear() {
		this.cabeza = null;
		this.tamano = 0;
		// Los ids por orden de llegada: así estaría la lista si nadie se moviera.
		this.llegada = [];
		this.busquedas = [];
		this.total = 0;
		this.totalQuieta = 0;
		this.reloj = 0;
		this.recoger();
	}

	/** Lo que solo existe mientras dura una operación. */
	recoger() {
		this.actual = null;
		this.anterior = null;
		this.previo = null;
		// El nodo que está fuera de la fila, y delante de quién espera.
		this.suelto = null;
	}

	/** Los nodos a los que se llega siguiendo los enlaces. */
	get nodos() {
		const lista = [];
		for (let n = this.cabeza; n && !lista.includes(n); n = n.sig) {
			lista.push(n);
		}
		return lista;
	}

	vacia() {
		if (!this.cabeza) {
			this.paso('vacia');
			return true;
		}
		return false;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const { nodos } = this;
		const puesto = nodos.findIndex(n => n.v === valor) + 1;
		this.contar('comparaciones', puesto || nodos.length);
		if (puesto) {
			this.paso('insertar.repetido', { valor: nodos[puesto - 1], puesto }, { encontrado: [nodos[puesto - 1]] });
			return;
		}
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const ultimo = nodos.at(-1);
		if (ultimo) {
			this.paso('insertar.recorre', { valor, ultimo }, { visitado: nodos.slice(0, -1), activo: [ultimo] });
		}
		this.anadirDetras(ultimo, valor);
	}

	anadirDetras(ultimo, valor) {
		const nuevo = { id: this.id(), v: valor, veces: 0, vista: 0, sig: null };
		if (ultimo) {
			ultimo.sig = nuevo;
		}
		else {
			this.cabeza = nuevo;
		}
		this.tamano++;
		this.llegada.push(nuevo.id);
		this.contar('enlaces');
		this.paso(ultimo ? 'insertar.alFinal' : 'insertar.unico', { valor: nuevo, ultimo }, { nuevo: [nuevo] });
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		if (this.vacia()) {
			return;
		}
		const puesto = this.localizar(valor);
		const n = this.actual;
		if (n) {
			n.vista = ++this.reloj;
			this.anotar(valor, puesto, this.llegada.indexOf(n.id) + 1);
			this.paso('buscar.si', { valor, actual: n, puesto }, { encontrado: [n], activo: [this.busquedas.at(-1)] });
			this.recolocar(n, puesto);
		}
		else {
			const ultimo = this.anterior;
			this.recoger();
			this.anotar(valor, this.tamano, this.tamano);
			this.paso('buscar.no', { valor, ultimo, coste: this.tamano }, { activo: [this.busquedas.at(-1)] });
		}
		this.recoger();
	}

	/** Compara uno a uno y devuelve el puesto. Deja señalados los dos nodos de antes. */
	localizar(valor) {
		let puesto = 1;
		for (this.actual = this.cabeza; this.actual; this.actual = this.actual.sig) {
			this.contar('comparaciones');
			if (this.actual.v === valor) {
				break;
			}
			this.paso('buscar.distinto', { valor, actual: this.actual }, { comparando: [this.actual] });
			this.previo = this.anterior;
			this.anterior = this.actual;
			puesto++;
		}
		return puesto;
	}

	/** Guarda lo que ha costado y lo que habría costado sin mover nunca a nadie. */
	anotar(valor, coste, quieta) {
		this.busquedas = [...this.busquedas, { id: this.id('b'), v: valor, coste, quieta }].slice(-BUSQUEDAS_A_LA_VISTA);
		this.total += coste;
		this.totalQuieta += quieta;
	}

	// ---- Recolocar --------------------------------------------------------------

	// Todas las reglas mueven un nodo con los mismos tres cambios de enlace.

	/** El nodo de antes se salta al encontrado, que queda fuera de la fila. */
	sacar(n) {
		this.anterior.sig = n.sig;
		this.suelto = { nodo: n, junto: n.sig };
		this.contar('enlaces');
	}

	/** El encontrado señala al nodo delante del que va a quedar. */
	apuntar(n, b) {
		n.sig = b;
		this.suelto.junto = b;
		this.contar('enlaces');
	}

	/** Quien va antes de ese hueco, sea un nodo o la cabeza, señala al encontrado. */
	meter(n, a) {
		if (a) {
			a.sig = n;
		}
		else {
			this.cabeza = n;
		}
		this.contar('enlaces');
		this.recoger();
	}

	// ---- Varias búsquedas seguidas ------------------------------------------------

	buscarVarios({ valores }) {
		if (this.vacia()) {
			return;
		}
		const { total, totalQuieta } = this;
		for (const valor of valores) {
			const orden = this.nodos;
			this.enSilencio(() => this.buscar({ valor }));
			this.resumirBusqueda(valor, orden);
		}
		const [gastadas, quieta] = [this.total - total, this.totalQuieta - totalQuieta];
		const clave = gastadas < quieta ? 'mejor' : gastadas > quieta ? 'peor' : 'igual';
		this.paso(`serie.${clave}`, { gastadas, quieta, diferencia: Math.abs(quieta - gastadas) });
	}

	/** En una serie interesa el resultado de cada búsqueda, no todos sus pasos. */
	enSilencio(hacer) {
		const { grabador } = this;
		this.grabador = null;
		hacer();
		this.grabador = grabador;
	}

	resumirBusqueda(valor, orden) {
		const n = orden.find(x => x.v === valor);
		const activo = [this.busquedas.at(-1)];
		if (!n) {
			this.paso('serie.no', { valor, coste: orden.length }, { activo });
			return;
		}
		const puesto = orden.indexOf(n) + 1;
		const ahora = this.nodos.indexOf(n) + 1;
		this.paso(`serie.${this.claveEnSerie(puesto, ahora)}`, { valor: n, puesto, ahora, a: orden[puesto - 2], veces: n.veces }, { encontrado: [n], activo });
	}

	// ---- Eliminar ---------------------------------------------------------------

	eliminar({ valor }) {
		if (this.vacia()) {
			return;
		}
		this.localizar(valor);
		const { actual: n, anterior: a } = this;
		this.recoger();
		if (n) {
			this.quitar(n, a);
		}
		else {
			this.paso('eliminar.no', { valor, ultimo: a });
		}
	}

	quitar(n, a) {
		const b = n.sig;
		if (a) {
			a.sig = b;
		}
		else {
			this.cabeza = b;
		}
		this.tamano--;
		this.llegada = this.llegada.filter(id => id !== n.id);
		this.suelto = { nodo: n, junto: b };
		this.contar('enlaces');
		const caso = a ? (b ? 'salta' : 'ultimo') : (b ? 'primero' : 'unico');
		this.paso(`eliminar.${caso}`, { nodo: n, a, b }, { borrar: [n], activo: a ? [`${a.id}.sig`] : [] });
		this.recoger();
		this.paso(this.cabeza ? 'eliminar.fin' : 'eliminar.finVacia', { nodo: { texto: n.v }, tamano: this.tamano });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		if (this.tamano === 0) {
			return 'Lista vacía.';
		}
		return `Lista de ${this.tamano}, desde la cabeza: ${this.nodos.map(n => this.nombrar(n)).join(', ')}. Comparaciones al buscar: ${this.total}; sin mover nada: ${this.totalQuieta}.`;
	}

	nombrar(n) {
		return n.v;
	}
}

// ---- Las tres reglas ----------------------------------------------------------------

/** El encontrado pasa al primer puesto. */
export class MoverAlFrente extends ListaAutoorganizada {
	recolocar(n, puesto) {
		if (puesto === 1) {
			this.paso('regla.yaEsta', { valor: n }, { encontrado: [n] });
			return;
		}
		const { anterior: a, cabeza: primero } = this;
		const datos = { valor: n, puesto, a, b: n.sig, primero };
		this.sacar(n);
		this.paso(datos.b ? 'frente.saca' : 'frente.sacaUltimo', datos, { activo: [n, `${a.id}.sig`] }, puesto > 2 ? { respuesta: 1 } : {});
		this.anterior = null;
		this.apuntar(n, primero);
		this.paso('frente.enlaza', datos, { activo: [n, `${n.id}.sig`] });
		this.meter(n, null);
		this.paso('frente.cabeza', datos, { encontrado: [n] });
	}

	claveEnSerie(puesto) {
		return puesto === 1 ? 'yaEsta' : 'frente';
	}
}

/** El encontrado cambia su puesto con el que tiene justo delante. */
export class Trasponer extends ListaAutoorganizada {
	/** El dibujo señala también al nodo que va dos por detrás: solo esta regla lo necesita. */
	get usaPrevio() {
		return true;
	}

	recolocar(n, puesto) {
		if (puesto === 1) {
			this.paso('regla.yaEsta', { valor: n }, { encontrado: [n] });
			return;
		}
		const { anterior: a, previo: p } = this;
		const datos = { valor: n, puesto, a, b: n.sig, p };
		this.sacar(n);
		this.paso(datos.b ? 'trasponer.saca' : 'trasponer.sacaUltimo', datos, { activo: [n, `${a.id}.sig`] }, puesto > 2 ? { respuesta: 0 } : {});
		this.apuntar(n, a);
		this.paso('trasponer.enlaza', datos, { activo: [n, `${n.id}.sig`] });
		this.meter(n, p);
		this.paso(p ? 'trasponer.engancha' : 'trasponer.cabeza', datos, { encontrado: [n], activo: p ? [`${p.id}.sig`] : [] });
	}

	claveEnSerie(puesto) {
		return puesto === 1 ? 'yaEsta' : 'trasponer';
	}
}

/** Cada nodo cuenta sus búsquedas, y la lista va de más a menos buscado. */
export class PorFrecuencia extends ListaAutoorganizada {
	recolocar(n, puesto) {
		const { anterior: a } = this;
		n.veces++;
		this.paso('frecuencia.suma', { valor: n, veces: n.veces }, { activo: [n] });
		const datos = { valor: n, veces: n.veces, a, b: n.sig, suyas: a?.veces };
		if (puesto === 1) {
			this.paso('regla.yaEsta', datos, { encontrado: [n] });
		}
		else if (a.veces >= n.veces) {
			this.paso('frecuencia.quieto', datos, { encontrado: [n], comparando: [a] }, { respuesta: 1 });
		}
		else {
			this.sacar(n);
			this.paso(datos.b ? 'frecuencia.saca' : 'frecuencia.sacaUltimo', datos, { activo: [n, `${a.id}.sig`] }, { respuesta: 0 });
			this.adelantar(n);
		}
	}

	/** No se puede volver atrás, así que el sitio se busca otra vez desde la cabeza. */
	adelantar(n) {
		const { nodos } = this;
		const i = nodos.findIndex(x => x.veces < n.veces);
		const [p, b] = [nodos[i - 1], nodos[i]];
		this.anterior = null;
		this.actual = null;
		this.previo = null;
		this.contar('visitas', i + 1);
		this.apuntar(n, b);
		const datos = { valor: n, veces: n.veces, b, suyas: b.veces, p };
		this.paso('frecuencia.enlaza', datos, { activo: [n, `${n.id}.sig`], visitado: nodos.slice(0, i) });
		this.meter(n, p);
		this.paso(p ? 'frecuencia.engancha' : 'frecuencia.cabeza', datos, { encontrado: [n], activo: p ? [`${p.id}.sig`] : [] });
	}

	claveEnSerie(puesto, ahora) {
		return puesto === 1 ? 'yaEstaYSuma' : ahora < puesto ? 'adelanta' : 'quieto';
	}

	nombrar(n) {
		return `${n.v} (buscado ${n.veces === 1 ? 'una vez' : `${n.veces} veces`})`;
	}
}
