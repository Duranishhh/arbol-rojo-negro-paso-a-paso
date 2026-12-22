import { Modelo } from '../../../nucleo/modelo.js';

/** Claves que admite el dibujo en una sola cadena. */
const MAXIMO = 7;

/** Cómo se señala, al añadir varias, la que no llega a entrar. */
const SENAL = { repetida: 'encontrado', llena: 'descartado' };

/**
 * Tabla hash con encadenamiento: un arreglo de cubetas y, en cada una, una lista
 * con todas las claves que han dado el mismo resto.
 *
 * Aquí está lo común. Cada variante decide en qué punto de la cadena entra una
 * clave nueva (sitio) y cuándo se puede dejar de mirar (comparar).
 */
export class HashEncadenado extends Modelo {
	crear({ cubetas = 7 } = {}) {
		this.cubetas = Array.from({ length: cubetas }, () => ({ cabeza: null, raiz: null }));
		this.tamano = 0;
		// La cuenta de la operación en curso: la clave y la cubeta que le toca.
		this.calculo = null;
		// Orden en que se ve una cadena mientras alguno de sus nodos está suelto.
		this.fila = null;
	}

	// ---- El cálculo -----------------------------------------------------------

	indiceDe(clave) {
		return clave % this.cubetas.length;
	}

	calcular(clave) {
		const m = this.cubetas.length;
		const i = this.indiceDe(clave);
		this.calculo = { dato: this.dato(clave), i };
		this.contar('calculos');
		this.paso('calculo', { clave: this.calculo.dato, m, i, ultima: m - 1 }, { activo: [this.calculo.dato, `t[${i}]`] }, { respuesta: this.candidatas(clave, i) });
		return i;
	}

	/** Tres cubetas creíbles para la pregunta; una es el cociente, que se confunde con el resto. */
	candidatas(clave, i) {
		const m = this.cubetas.length;
		const posibles = [i, Math.floor(clave / m), clave % 10, (i + 1) % m, (i + 2) % m].filter(c => c < m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(i), opciones: elegidas.map(c => `A la ${c}`) };
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		const antes = this.tamano;
		this.anadirEn(this.calcular(clave));
		if (this.tamano > antes && this.tamano === this.cubetas.length + 1) {
			this.paso('carga.pasaDeUno', { tamano: this.tamano, m: this.cubetas.length });
		}
		this.terminar();
	}

	/** Añade la clave ya calculada. Devuelve cómo ha ido: 'nueva', 'repetida' o 'llena'. */
	anadirEn(i) {
		const { dato: clave } = this.calculo;
		if (this.cubetas[i].cabeza) {
			this.paso('insertar.mirar', { clave, i }, { activo: [`t[${i}]`] }, { respuesta: 1 });
		}
		const parada = this.recorrer(i);
		if (parada.igual) {
			this.paso('insertar.repetida', { clave: parada.actual }, { encontrado: [parada.actual] });
			return 'repetida';
		}
		if (this.cadena(i).length >= MAXIMO) {
			this.paso('cubeta.llena', { maximo: MAXIMO, clave });
			return 'llena';
		}
		this.intercalar(i, ...this.sitio(i, parada));
		return 'nueva';
	}

	/** Entre qué dos nodos entra: donde se ha parado la búsqueda. */
	sitio(i, { anterior, actual }) {
		return [anterior, actual];
	}

	textoNuevo(a, b) {
		return b ? 'insertar.antesDe' : a ? 'insertar.alFinal' : 'insertar.vacia';
	}

	nodo(dato) {
		return { id: this.id(), v: dato.v, sig: null, desde: dato.id };
	}

	/** Enlaza un nodo nuevo entre a y b. Primero su propio enlace: al revés se perdería b. */
	intercalar(i, a, b) {
		const nuevo = this.nodo(this.calculo.dato);
		const nodos = this.cadena(i);
		nodos.splice(a ? nodos.indexOf(a) + 1 : 0, 0, nuevo);
		this.fila = { i, nodos };
		this.paso(this.textoNuevo(a, b), { clave: nuevo, i, a, b }, { nuevo: [nuevo] });
		if (b) {
			nuevo.sig = b;
			this.contar('enlaces');
			this.paso('insertar.apunta', { clave: nuevo, b }, { nuevo: [nuevo], activo: [`${nuevo.id}.sig`] }, { respuesta: 0 });
		}
		this.senalar(i, a, nuevo);
		this.fila = null;
		this.tamano++;
		const enlace = a ? `${a.id}.sig` : `t[${i}].sig`;
		this.paso(a ? 'insertar.engancha' : b ? 'insertar.primera' : 'insertar.unica', { clave: nuevo, i, a }, { nuevo: [nuevo], activo: [enlace] });
	}

	/** El enlace que sale de a (o de la cubeta, si a es nulo) pasa a señalar a n. */
	senalar(i, a, n) {
		if (a) {
			a.sig = n;
		}
		else {
			this.cubetas[i].cabeza = n;
		}
		this.contar('enlaces');
	}

	/** Añade muchas de una vez, con un solo paso por clave. */
	cargar({ claves }) {
		for (const clave of claves) {
			const { como, i } = this.enSilencio(() => {
				const cubeta = this.calcular(clave);
				return { i: cubeta, como: this.anadirEn(cubeta) };
			});
			const nodo = this.nodosDe(i).find(n => n.v === clave) || this.calculo.dato;
			this.paso(`cargar.${como}`, { clave: nodo, i }, { [SENAL[como] || 'nuevo']: [nodo] });
		}
		this.calculo = null;
		this.paso('cargar.fin', { carga: this.carga(), peor: this.peor() });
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

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		const { actual } = this.localizar(this.calcular(clave));
		if (actual) {
			this.paso('buscar.si', { nodo: actual, veces: this.cuenta.comparaciones, tamano: this.tamano }, { encontrado: [actual] });
		}
		this.terminar();
	}

	/** Busca la clave en su cubeta. Si no está, lo cuenta y devuelve un objeto vacío. */
	localizar(i) {
		const { dato: clave } = this.calculo;
		if (!this.cubetas[i].cabeza) {
			this.paso('buscar.vacia', { clave, i }, { activo: [`t[${i}]`] }, { respuesta: 1 });
			return {};
		}
		const parada = this.recorrer(i);
		if (!parada.igual) {
			this.paso('buscar.no', { clave, i, veces: this.cuenta.comparaciones, tamano: this.tamano }, { descartado: this.cadena(i) }, { respuesta: 1 });
			return {};
		}
		return parada;
	}

	/** Recorre la cadena hasta dar con la clave o saber que no está. */
	recorrer(i) {
		const { dato: clave } = this.calculo;
		const vistos = [];
		let anterior = null;
		let actual = this.cubetas[i].cabeza;
		while (actual) {
			this.contar('comparaciones');
			if (actual.v === clave.v) {
				return { anterior, actual, igual: true };
			}
			if (!this.comparar(clave, actual, vistos)) {
				return { anterior, actual, igual: false };
			}
			vistos.push(actual);
			anterior = actual;
			actual = actual.sig;
		}
		return { anterior, actual, igual: false };
	}

	/** Cuenta una comparación fallida. Devuelve si tiene sentido seguir. */
	comparar(clave, actual, vistos) {
		this.paso(actual.sig ? 'comparar.distinta' : 'comparar.ultima', { clave, actual }, { comparando: [actual], descartado: vistos });
		return true;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.calcular(clave);
		const { anterior, actual } = this.localizar(i);
		if (actual) {
			this.desenganchar(i, anterior, actual);
		}
		this.terminar();
	}

	/** Quien señalaba al nodo pasa a señalar al que venía detrás. */
	desenganchar(i, a, nodo) {
		const b = nodo.sig;
		this.paso('eliminar.encontrada', { nodo }, { borrar: [nodo] });
		this.fila = { i, nodos: this.cadena(i) };
		this.senalar(i, a, b);
		this.tamano--;
		const caso = a ? (b ? 'eliminar.intermedia' : 'eliminar.ultima') : (b ? 'eliminar.primera' : 'eliminar.unica');
		const cambia = b ? (a ? `${a.id}.sig` : `t[${i}].sig`) : a || `t[${i}]`;
		this.paso(caso, { nodo, i, a, b }, { borrar: [nodo], activo: [cambia] }, { respuesta: a ? 1 : 0 });
		this.fila = null;
		this.paso('eliminar.fin', { nodo: { texto: nodo.v }, tamano: this.tamano });
	}

	vaciar() {
		this.crear({ cubetas: this.cubetas.length });
		this.paso('vaciar');
	}

	terminar() {
		this.calculo = null;
		this.fila = null;
	}

	// ---- Consultas ------------------------------------------------------------

	/** Nodos de una cadena siguiendo sus enlaces. */
	cadena(i) {
		const nodos = [];
		for (let n = this.cubetas[i].cabeza; n && !nodos.includes(n); n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	/** Todos los nodos de una cubeta, esté como esté guardada. */
	nodosDe(i) {
		return this.cadena(i);
	}

	claves() {
		return this.cubetas.flatMap((_, i) => this.nodosDe(i).map(n => n.v));
	}

	/** Factor de carga: claves por cubeta, de media. */
	carga() {
		return this.tamano / this.cubetas.length;
	}

	/** Comparaciones que cuesta, como mucho, encontrar una clave. */
	peor() {
		return Math.max(...this.cubetas.map((_, i) => this.cadena(i).length));
	}

	describirCubeta(i) {
		return this.cadena(i).map(n => n.v).join(', ');
	}

	describir() {
		const m = this.cubetas.length;
		if (this.tamano === 0) {
			return `Tabla de ${m} cubetas, todas vacías.`;
		}
		const llenas = this.cubetas.map((_, i) => i).filter(i => this.nodosDe(i).length > 0);
		return `Tabla de ${m} cubetas. Claves: ${this.tamano}. ${llenas.map(i => `Cubeta ${i}: ${this.describirCubeta(i)}.`).join(' ')}`;
	}
}

/** La clave nueva entra la primera de la cadena. */
export class HashPorElPrincipio extends HashEncadenado {
	sitio(i) {
		return [null, this.cubetas[i].cabeza];
	}

	textoNuevo(a, b) {
		return b ? 'insertar.colision' : 'insertar.vacia';
	}
}

/** Cada cadena va de menor a mayor: al ver una mayor ya se puede parar. */
export class HashOrdenado extends HashEncadenado {
	comparar(clave, actual, vistos) {
		const sigue = actual.v < clave.v;
		const texto = !sigue ? 'orden.mayor' : actual.sig ? 'orden.menor' : 'orden.ultima';
		this.paso(texto, { clave, actual }, { comparando: [actual], descartado: vistos }, texto === 'orden.ultima' ? {} : { respuesta: sigue ? 0 : 1 });
		return sigue;
	}
}
