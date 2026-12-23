import { ArbolBusqueda } from '../../_comun/arbol.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO = 15;

const NOMBRE = { izq: 'izquierda', der: 'derecha' };

/** Los niveles justos para n nodos: en k niveles caben 2 elevado a k, menos uno. */
export function nivelesJustos(n) {
	let niveles = 0;
	while (2 ** niveles - 1 < n) {
		niveles++;
	}
	return niveles;
}

/**
 * Algoritmo de Day, Stout y Warren: estirar el árbol en una columna y comprimirla.
 *
 * Estos campos solo existen mientras dura una operación:
 * - actual: el nodo por el que va la primera fase.
 * - filas: los niveles para los que se hace sitio en el dibujo. Se fija al empezar
 *   cada fase o pasada, para que un giro solo mueva lo que de verdad cambia.
 * - pasada: { hechos, giros } de la pasada en marcha.
 */
export class EquilibrarTodo extends ArbolBusqueda {
	crear() {
		super.crear();
		this.despejar();
	}

	despejar() {
		this.actual = null;
		this.filas = null;
		this.pasada = null;
	}

	// ---- Insertar -------------------------------------------------------------

	/** Baja de una vez: aquí interesa la forma que queda, no la búsqueda. */
	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('insertar.lleno', { maximo: MAXIMO });
			return;
		}
		const camino = [];
		let lado = null;
		for (let n = this.raiz; n; n = n[lado]) {
			this.contar('comparaciones');
			if (n.v === valor) {
				this.paso('insertar.repetido', { valor: n }, { encontrado: [n] });
				return;
			}
			camino.push(n);
			lado = valor < n.v ? 'izq' : 'der';
		}
		const padre = camino.at(-1) || null;
		const nuevo = this.nodo(valor);
		this.enganchar(padre, lado, nuevo);
		this.tamano++;
		this.paso(padre ? 'insertar.hoja' : 'insertar.raiz', { valor: nuevo, padre, lado: NOMBRE[lado] }, { visitado: camino, nuevo: [nuevo] });
	}

	// ---- Las tres operaciones ---------------------------------------------------

	equilibrar() {
		if (this.noHaceFalta()) {
			return;
		}
		const antes = this.altura();
		this.estirar();
		this.encoger(antes);
	}

	hacerColumna() {
		if (!this.noHaceFalta()) {
			this.estirar();
			this.despejar();
		}
	}

	comprimir() {
		if (this.noHaceFalta()) {
			return;
		}
		const torcido = this.columna().find(n => n.izq);
		if (torcido) {
			this.paso('comprimir.no', { nodo: torcido, hijo: torcido.izq }, { error: [torcido.izq] });
			return;
		}
		this.encoger(this.altura());
	}

	noHaceFalta() {
		if (this.tamano < 2) {
			this.paso(this.raiz ? 'uno' : 'vacio', { nodo: this.raiz });
			return true;
		}
		return false;
	}

	// ---- Primera fase: la columna -------------------------------------------------

	/** Gira hacia la derecha hasta que ningún nodo tiene hijo izquierdo. */
	estirar() {
		this.filas = this.tamano;
		this.actual = this.raiz;
		this.paso('columna.empieza', { nodo: this.raiz }, { activo: [this.raiz] });
		if (!this.nodos().some(n => n.izq)) {
			this.contar('visitas', this.tamano);
			this.actual = null;
			this.paso('columna.yaEs', { total: this.tamano }, { visitado: this.columna() });
			return;
		}
		while (this.actual) {
			if (this.actual.izq) {
				this.enderezar(this.actual);
			}
			else {
				this.bajarPorLaColumna();
			}
		}
		this.paso('columna.fin', { total: this.tamano }, { visitado: this.columna() });
	}

	enderezar(nodo) {
		const hijo = nodo.izq;
		const medio = hijo.der;
		this.rotar(nodo, false);
		this.actual = hijo;
		this.paso(medio ? 'columna.gira.rama' : 'columna.gira', { nodo, hijo, medio }, { visitado: this.columnaHasta(hijo), activo: [hijo, nodo] }, { respuesta: 0 });
	}

	/** Deja atrás, de una vez, todos los nodos seguidos que ya no tienen hijo izquierdo. */
	bajarPorLaColumna() {
		const desde = this.actual;
		const listos = [];
		while (this.actual && !this.actual.izq) {
			listos.push(this.actual);
			this.contar('visitas');
			this.actual = this.actual.der;
		}
		if (this.actual) {
			this.paso('columna.baja', { desde, listos, cuantos: listos.length, nodo: this.actual },
				{ visitado: this.columnaHasta(this.actual), activo: [this.actual] }, { respuesta: 1 });
		}
	}

	// ---- Segunda fase: las pasadas --------------------------------------------------

	/** Comprime la columna. antes: los niveles que tenía el árbol al empezar. */
	encoger(antes) {
		const total = this.tamano;
		const niveles = nivelesJustos(total + 1) - 1;
		// Los nodos con los que se llenan todos los niveles, menos quizá el último.
		const llenan = 2 ** niveles - 1;
		const sobran = total - llenan;
		this.filas = total;
		this.paso(sobran ? 'cuenta.sobran' : 'cuenta.justa', { total, niveles, llenan, sobran }, {}, this.preguntarSobran(sobran, llenan));
		if (sobran) {
			this.hacerPasada('hojas', sobran, 2 * sobran);
		}
		for (let quedan = llenan; quedan > 1; quedan = (quedan - 1) / 2) {
			this.hacerPasada('mitad', (quedan - 1) / 2, quedan);
		}
		this.despejar();
		const ahora = this.altura();
		this.paso(ahora < antes ? 'fin.masBajo' : 'fin.igual', { raiz: this.raiz, total, antes, ahora, giros: this.cuenta.rotaciones }, { encontrado: [this.raiz] });
	}

	/**
	 * Baja por la columna girando un nodo sí y otro no. tramo: los nodos de la columna,
	 * contados desde arriba, que toman parte.
	 */
	hacerPasada(tipo, giros, tramo) {
		this.filas = this.altura();
		this.pasada = { hechos: 0, giros };
		const columna = this.columna();
		const pendientes = columna.slice(0, tramo);
		// Tras la primera pasada a la mitad, lo último de la columna ya es una rama terminada.
		const fin = columna[tramo];
		const momento = tipo === 'mitad' && fin ? 'sigue' : 'empieza';
		this.paso(`${tipo}.${momento}${giros === 1 ? '.una' : ''}`, { giros, quedan: tramo, primero: this.raiz, fin }, { frontera: pendientes });
		let previo = null;
		for (let nodo = this.raiz; this.pasada.hechos < giros; nodo = previo.der) {
			const hijo = nodo.der;
			const medio = hijo.izq;
			const extra = previo ? this.preguntarTurno(previo, nodo) : {};
			this.rotar(nodo, true);
			this.pasada.hechos++;
			// Tras el último giro ya no espera nadie, aunque la columna siga.
			const esperan = this.pasada.hechos < giros ? pendientes.slice(2 * this.pasada.hechos) : [];
			this.paso(`${tipo}.gira${medio ? '.rama' : ''}`, { nodo, hijo, medio, previo },
				{ activo: [nodo, hijo], frontera: esperan }, extra);
			previo = hijo;
		}
		this.pasada = null;
	}

	// ---- Preguntas --------------------------------------------------------------

	/** Para confundir: los que llenan los niveles y la mitad de todos. */
	preguntarSobran(sobran, llenan) {
		const opciones = [...new Set([sobran, this.tamano >> 1, llenan])].sort((a, b) => a - b);
		return opciones.length < 2 ? {} : { respuesta: { correcta: opciones.indexOf(sobran), opciones: opciones.map(String) } };
	}

	/** Para confundir: el que acaba de subir y el siguiente al que toca. */
	preguntarTurno(previo, toca) {
		const opciones = [previo, toca, toca.der];
		// Que la buena no caiga siempre en el mismo puesto.
		const corte = (this.tamano + this.pasada.hechos) % 3;
		const puestas = [...opciones.slice(corte), ...opciones.slice(0, corte)];
		return { respuesta: { correcta: puestas.indexOf(toca), opciones: puestas.map(n => `El ${mostrar(n.v)}`) } };
	}

	// ---- Consultas ----------------------------------------------------------------

	/** Los nodos que se encuentran bajando desde la raíz siempre por la derecha. */
	columna() {
		const nodos = [];
		for (let n = this.raiz; n; n = n.der) {
			nodos.push(n);
		}
		return nodos;
	}

	/** Los de la columna que están por encima de n. */
	columnaHasta(n) {
		const nodos = this.columna();
		return nodos.slice(0, nodos.indexOf(n));
	}
}
