import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 12;
export const TOPE = 4;
const CABECERA = 'cabecera';

/**
 * Cada nodo es una torre: { id, v, sig }, donde sig[0] es su siguiente en el
 * nivel 1, sig[1] en el nivel 2... La altura de la torre es sig.length.
 * La cabecera es una torre más, sin valor, tan alta como la mayor de todas.
 */
class Saltos extends Modelo {
	crear() {
		this.cabecera = { id: CABECERA, sig: [null] };
		this.tamano = 0;
		// Un nodo que todavía no está en el nivel 1, o que acaba de salir de él.
		this.suelto = null;
		this.monedas = [];
		this.terminar();
	}

	/** Olvida las variables de la operación. */
	terminar() {
		this.actual = null;
		this.nivel = null;
		// Los enlaces por los que se ha avanzado.
		this.camino = [];
		// Por cada nivel, el último nodo en el que se paró antes de bajar.
		this.previos = [];
		this.apunta = false;
	}

	get niveles() {
		return this.cabecera.sig.length;
	}

	/** Los nodos enlazados en un nivel, contando desde 1. */
	enNivel(nivel) {
		const lista = [];
		for (let n = this.cabecera.sig[nivel - 1]; n; n = n.sig[nivel - 1]) {
			lista.push(n);
		}
		return lista;
	}

	get nodos() {
		return this.enNivel(1);
	}

	/** Los enlazados y el suelto, en el orden en que se dibujan. */
	get visibles() {
		const { nodos, suelto } = this;
		return suelto && !nodos.includes(suelto) ? [...nodos, suelto].sort((a, b) => a.v - b.v) : nodos;
	}

	/** Cómo se nombra en las frases un nodo, que puede ser la cabecera. */
	ver(n) {
		return n === this.cabecera ? { texto: 'la cabecera', id: CABECERA } : n;
	}

	hueco(n, nivel) {
		return `${n.id}.${nivel}`;
	}

	enlace(n, nivel) {
		return `${n.id}.sig${nivel}`;
	}

	/** El camino recorrido y las paradas de cada nivel, además de lo que se pida. */
	marcas(propias = {}) {
		const ocupados = new Set(Object.values(propias).flat().map(x => x.id ?? x));
		const libres = ids => ids.filter(id => !ocupados.has(id));
		const paradas = this.previos.map((n, i) => n && this.hueco(n, i + 1)).filter(Boolean);
		const { camino } = this;
		return this.apunta
			? { solucion: libres(camino), frontera: libres(paradas), ...propias }
			: { solucion: libres([...camino, ...paradas]), ...propias };
	}

	// ---- Recorrer ---------------------------------------------------------------

	/**
	 * Avanza mientras el siguiente sea menor y, si no lo es, baja un nivel.
	 * Devuelve el nodo con ese valor, o null. Con «apunta» se recuerda dónde se
	 * ha parado en cada nivel: son los enlaces que habrá que cambiar.
	 */
	recorrer(valor, apunta = false) {
		this.apunta = apunta;
		this.actual = this.cabecera;
		this.nivel = this.niveles;
		this.paso('ir.empieza', { valor, nivel: this.nivel }, this.marcas({ activo: [this.hueco(this.actual, this.nivel)] }));
		for (;;) {
			const sig = this.actual.sig[this.nivel - 1];
			if (sig) {
				this.contar('comparaciones');
			}
			if (sig && sig.v < valor) {
				this.avanzar(valor, sig);
			}
			else if (this.nivel > 1) {
				this.bajar(valor, sig);
			}
			else {
				return this.llegar(valor, sig);
			}
		}
	}

	preguntar(correcta) {
		const enMedio = this.nivel > 1 ? 'Bajar al nivel {abajo}' : 'Parar: es el que buscamos';
		return { respuesta: { correcta, opciones: ['Avanzar hasta {sig}', enMedio, 'Parar: {valor} no está'] } };
	}

	avanzar(valor, sig) {
		const { actual, nivel } = this;
		const pregunta = this.preguntar(0);
		this.camino.push(this.enlace(actual, nivel));
		this.actual = sig;
		this.paso('ir.avanza', { valor, nivel, abajo: nivel - 1, actual: this.ver(actual), sig }, this.marcas({ activo: [this.hueco(sig, nivel)], comparando: [sig] }), pregunta);
	}

	bajar(valor, sig) {
		const { actual, nivel } = this;
		const clave = !sig ? 'ir.bajaFin' : sig.v === valor ? 'ir.bajaIgual' : 'ir.baja';
		const pregunta = clave === 'ir.baja' ? this.preguntar(1) : {};
		this.previos[nivel - 1] = actual;
		this.nivel--;
		this.paso(clave, { valor, nivel, abajo: this.nivel, actual: this.ver(actual), sig },
			this.marcas({ activo: [this.hueco(actual, this.nivel)], comparando: sig ? [sig] : [] }), pregunta);
	}

	/** En el nivel 1 están todos: si el siguiente no es, no está. */
	llegar(valor, sig) {
		const { actual } = this;
		this.previos[0] = actual;
		const datos = { valor, nivel: 1, abajo: 0, actual: this.ver(actual), sig };
		if (!sig) {
			this.paso('llega.fin', datos, this.marcas({ activo: [this.hueco(actual, 1)] }));
			return null;
		}
		const esta = sig.v === valor;
		this.paso(esta ? 'llega.esta' : 'llega.mayor', datos, this.marcas({ activo: [this.hueco(actual, 1)], [esta ? 'encontrado' : 'comparando']: [sig] }), this.preguntar(esta ? 1 : 2));
		return esta ? sig : null;
	}

	buscar({ valor }) {
		if (this.tamano === 0) {
			this.paso('vacia');
			return;
		}
		// Los que miraría una lista ordenada corriente hasta poder responder.
		const lineal = Math.min(this.tamano, this.nodos.filter(n => n.v < valor).length + 1);
		const n = this.recorrer(valor);
		const datos = { valor: n || valor, pasos: this.cuenta.comparaciones, lineal };
		this.paso(n ? 'buscar.si' : 'buscar.no', datos, this.marcas({ encontrado: n ? [n] : [] }));
		this.terminar();
	}

	// ---- Insertar ---------------------------------------------------------------

	/** Deja en «previos» el sitio de un valor nuevo. Falso si no puede entrar. */
	encontrarSitio(valor) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return false;
		}
		if (this.tamano === 0) {
			this.apunta = true;
			this.previos = [this.cabecera];
			this.paso('insertar.vacia', { valor }, { frontera: [this.hueco(this.cabecera, 1)] });
			return true;
		}
		const repetido = this.recorrer(valor, true);
		this.actual = null;
		if (repetido) {
			this.terminar();
			this.paso('insertar.repetido', { valor: repetido }, { encontrado: [repetido] });
		}
		return !repetido;
	}

	/** El nodo nuevo ocupa su hueco en el dibujo, pero nadie lo señala todavía. */
	reservar(valor, altura) {
		this.contar('reservas');
		this.suelto = { id: this.id(), v: valor, sig: Array(altura).fill(null) };
		return this.suelto;
	}

	/** Si la torre es la más alta, los niveles nuevos salen de la cabecera. */
	crecer(nuevo) {
		const antes = this.niveles;
		const altura = nuevo.sig.length;
		if (altura <= antes) {
			return;
		}
		for (let i = antes; i < altura; i++) {
			this.cabecera.sig.push(null);
			this.previos[i] = this.cabecera;
		}
		this.paso('insertar.crece', { valor: nuevo, antes, altura }, this.marcas({ nuevo: [nuevo], activo: this.previos.slice(antes).map((n, i) => this.hueco(n, antes + i + 1)) }));
	}

	/** De abajo arriba, engancha la torre en cada uno de sus niveles. */
	enganchar(nuevo) {
		this.camino = [];
		this.previos.length = nuevo.sig.length;
		nuevo.sig.forEach((_, i) => this.engancharNivel(nuevo, i + 1));
		this.suelto = null;
	}

	engancharNivel(nuevo, nivel) {
		const previo = this.previos[nivel - 1];
		const sig = previo.sig[nivel - 1];
		const datos = { nivel, valor: nuevo, a: this.ver(previo), b: sig };
		if (sig) {
			nuevo.sig[nivel - 1] = sig;
			this.contar('enlaces');
			this.paso('enganchar.suyo', datos, this.marcas({ nuevo: [nuevo], activo: [this.enlace(nuevo, nivel)] }));
		}
		previo.sig[nivel - 1] = nuevo;
		this.contar('enlaces');
		if (nivel === 1) {
			this.tamano++;
		}
		this.previos[nivel - 1] = null;
		this.paso(sig ? 'enganchar.previo' : 'enganchar.alFinal', datos, this.marcas({ nuevo: [nuevo], activo: [this.enlace(previo, nivel)] }));
	}

	completar(nuevo, clave = 'insertar.fin') {
		this.crecer(nuevo);
		this.enganchar(nuevo);
		this.terminar();
		this.monedas = [];
		this.paso(clave, { valor: nuevo, altura: nuevo.sig.length, enlaces: this.cuenta.enlaces, tamano: this.tamano }, { nuevo: [nuevo] });
	}

	// ---- Quitar -----------------------------------------------------------------

	/** Lo saca de todos sus niveles. Devuelve el nodo, o null si no estaba. */
	sacar(valor) {
		if (this.tamano === 0) {
			this.paso('vacia');
			return null;
		}
		const nodo = this.recorrer(valor, true);
		this.actual = null;
		if (!nodo) {
			return null;
		}
		this.suelto = nodo;
		this.camino = [];
		this.previos.length = nodo.sig.length;
		nodo.sig.forEach((sig, i) => {
			const previo = this.previos[i];
			previo.sig[i] = sig;
			this.previos[i] = null;
			this.contar('enlaces');
			this.paso('quitar.nivel', { nivel: i + 1, nodo, a: this.ver(previo), b: sig }, this.marcas({ borrar: [nodo], activo: [this.enlace(previo, i + 1)] }));
		});
		this.suelto = null;
		this.tamano--;
		this.terminar();
		this.paso('quitar.libera', { nodo: { texto: nodo.v }, tamano: this.tamano });
		return nodo;
	}

	/** Los niveles que se han quedado sin nadie desaparecen. */
	recortar() {
		const antes = this.niveles;
		while (this.niveles > 1 && !this.cabecera.sig.at(-1)) {
			this.cabecera.sig.pop();
		}
		if (this.niveles < antes) {
			this.paso('quitar.recorta', { antes, niveles: this.niveles }, { activo: [CABECERA] });
		}
	}

	vaciar() {
		if (this.tamano === 0) {
			this.paso('vacia');
			return;
		}
		this.crear();
		this.paso('vaciar');
	}

	describir() {
		const { visibles: todos, niveles } = this;
		if (todos.length === 0) {
			return 'Lista por saltos vacía: solo está la cabecera.';
		}
		const torres = todos.map(n => `${n.v} (altura ${n.sig.length})`).join(', ');
		return `Lista por saltos con ${todos.length === 1 ? 'un nodo' : `${todos.length} nodos`} y ${niveles === 1 ? 'un nivel' : `${niveles} niveles`}: ${torres}.`;
	}
}

/** La altura de cada torre se sortea a cara o cruz. */
export class SaltosAzar extends Saltos {
	insertar({ valor }) {
		if (this.encontrarSitio(valor)) {
			this.completar(this.sortearAltura(valor));
		}
		this.terminar();
	}

	insertarCon({ valor, altura }) {
		if (this.encontrarSitio(valor)) {
			const nuevo = this.reservar(valor, Number(altura));
			this.paso('insertar.elegida', { valor: nuevo, altura: nuevo.sig.length }, this.marcas({ nuevo: [nuevo] }));
			this.completar(nuevo);
		}
		this.terminar();
	}

	sortearAltura(valor) {
		const nuevo = this.reservar(valor, 1);
		this.paso('moneda.nace', { valor: nuevo }, this.marcas({ nuevo: [nuevo] }));
		while (nuevo.sig.length < TOPE) {
			const moneda = { id: this.id('m'), cara: this.azar(2) === 1 };
			this.monedas.push(moneda);
			if (moneda.cara) {
				nuevo.sig.push(null);
			}
			this.paso(moneda.cara ? 'moneda.cara' : 'moneda.cruz', { valor: nuevo, altura: nuevo.sig.length }, this.marcas({ nuevo: [nuevo], activo: [moneda] }));
			if (!moneda.cara) {
				return nuevo;
			}
		}
		this.paso('moneda.tope', { valor: nuevo, tope: TOPE }, this.marcas({ nuevo: [nuevo] }));
		return nuevo;
	}

	eliminar({ valor }) {
		if (this.sacar(valor)) {
			this.recortar();
		}
		this.terminar();
	}
}

/** Altura que toca por el puesto: 1, 2, 1, 3, 1, 2, 1, 4... */
export function alturaPerfecta(puesto) {
	let altura = 1;
	for (; puesto % 2 === 0 && altura < TOPE; puesto /= 2) {
		altura++;
	}
	return altura;
}

/** La altura depende del puesto: si los puestos se corren, hay que rehacerlo todo. */
export class SaltosPerfecta extends Saltos {
	insertar({ valor }) {
		if (this.encontrarSitio(valor)) {
			if (this.previos[0].sig[0]) {
				this.insertarEnMedio(valor);
			}
			else {
				this.insertarAlFinal(valor);
			}
		}
		this.terminar();
	}

	insertarAlFinal(valor) {
		const puesto = this.tamano + 1;
		const nuevo = this.reservar(valor, alturaPerfecta(puesto));
		this.paso('perfecta.final', { valor: nuevo, puesto, altura: nuevo.sig.length }, this.marcas({ nuevo: [nuevo] }));
		this.completar(nuevo, 'perfecta.dentro');
	}

	insertarEnMedio(valor) {
		const nuevo = this.reservar(valor, 1);
		this.previos.length = 1;
		this.camino = [];
		this.paso('perfecta.nace', { valor: nuevo }, this.marcas({ nuevo: [nuevo] }));
		this.enganchar(nuevo);
		this.terminar();
		this.paso('perfecta.seCorren', { valor: nuevo, puesto: this.nodos.indexOf(nuevo) + 1 }, { nuevo: [nuevo], error: this.descolocados().filter(n => n !== nuevo) });
		this.rehacer();
	}

	eliminar({ valor }) {
		const puesto = this.nodos.findIndex(n => n.v === valor) + 1;
		const nodo = this.sacar(valor);
		this.terminar();
		if (!nodo) {
			return;
		}
		if (puesto > this.tamano) {
			this.recortar();
			return;
		}
		this.paso('perfecta.seAdelantan', { nodo: { texto: nodo.v }, puesto }, { error: this.descolocados() });
		this.rehacer();
	}

	/** Los que no tienen la altura que toca por su puesto. */
	descolocados() {
		return this.nodos.filter((n, i) => n.sig.length !== alturaPerfecta(i + 1));
	}

	/** Se queda solo el nivel 1 y encima se montan los demás, uno a uno. */
	rehacer() {
		const { nodos } = this;
		if (this.niveles > 1) {
			[this.cabecera, ...nodos].forEach(n => { n.sig.length = 1; });
			this.paso('perfecta.desmonta', {}, { activo: [CABECERA] });
		}
		for (let nivel = 2; nivel <= TOPE && 2 ** (nivel - 1) <= nodos.length; nivel++) {
			const salto = 2 ** (nivel - 1);
			const elegidos = nodos.filter((_, i) => (i + 1) % salto === 0);
			this.montarNivel(elegidos);
			this.paso('perfecta.nivel', { nivel, salto, elegidos }, { activo: elegidos });
		}
		this.paso('perfecta.fin', { enlaces: this.cuenta.enlaces });
	}

	montarNivel(elegidos) {
		[this.cabecera, ...elegidos].forEach((n, i) => n.sig.push(elegidos[i] || null));
		this.contar('enlaces', elegidos.length);
	}
}
