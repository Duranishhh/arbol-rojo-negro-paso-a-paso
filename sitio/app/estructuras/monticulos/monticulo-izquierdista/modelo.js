import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 15;

/**
 * Montículo izquierdista de mínimos. Cada nodo guarda su distancia «d»: cuántos
 * nodos hay, contándolo a él, hasta el hueco más cercano por debajo. Un hueco
 * tiene distancia 0 y una hoja, 1.
 *
 * La fusión se hace en dos recorridos, que equivalen a la versión recursiva:
 * bajar por los caminos derechos colgando siempre la raíz menor y volver a subir
 * por los nodos colgados revisando sus hijos.
 */
export class MonticuloIzquierdista extends Modelo {
	crear() {
		this.raiz = null;
		// Solo mientras se fusiona: los dos trozos que faltan por unir, sus nombres
		// y los nodos por los que habrá que volver a subir.
		this.trozos = [null, null];
		this.titulos = null;
		this.camino = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	insertar({ valor }) {
		if (!this.caben(1)) {
			return;
		}
		const nuevo = this.nodo(valor);
		if (!this.raiz) {
			this.raiz = nuevo;
			this.paso('insertar.primero', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.separar(this.raiz, nuevo, ['El que había', 'El nuevo']);
		this.paso('insertar.llega', { valor: nuevo }, { nuevo: [nuevo] });
		this.fusionar();
	}

	extraer() {
		const { raiz } = this;
		if (!raiz) {
			this.paso('vacio');
			return;
		}
		this.paso('extraer.raiz', { raiz }, { borrar: [raiz] });
		const sale = { texto: raiz.v };
		const { izq, der } = raiz;
		if (izq && der) {
			this.separar(izq, der, ['Lado izquierdo', 'Lado derecho']);
			this.paso('extraer.quedan', { sale, izq, der }, { activo: [izq, der] });
			this.fusionar();
			return;
		}
		// Con un solo hijo, siempre es el izquierdo.
		this.raiz = izq;
		if (izq) {
			this.paso('extraer.soloIzquierdo', { sale, izq }, { encontrado: [izq] });
		}
		else {
			this.paso('extraer.unico', { sale });
		}
	}

	unir({ valores }) {
		if (!this.caben(valores.length)) {
			return;
		}
		const otro = this.montar(valores);
		const cuantos = valores.length;
		if (!this.raiz) {
			this.raiz = otro;
			this.paso('unir.vacio', { cuantos, raiz: otro }, { nuevo: [otro] });
			return;
		}
		this.separar(this.raiz, otro, ['Este', 'El otro']);
		this.paso('unir.llega', { cuantos, raiz: otro }, { nuevo: [otro] });
		this.fusionar();
	}

	consultar() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.contar('accesos');
		this.paso('consultar', { raiz: this.raiz }, { encontrado: [this.raiz] });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- La fusión --------------------------------------------------------------

	/** Deja los dos montículos sueltos, uno junto al otro, listos para fusionar. */
	separar(uno, otro, titulos) {
		this.raiz = null;
		this.trozos = [uno, otro];
		this.titulos = titulos;
		// Los nodos del segundo se pintan de otro color para ver dónde acaban.
		nodosDe(otro).forEach(n => { n.otro = true; });
	}

	fusionar() {
		while (this.trozos[0] && this.trozos[1]) {
			this.colgar(this.elegirMenor());
		}
		this.colgarResto();
		this.paso('vuelta.empieza', {}, { frontera: this.camino });
		while (this.camino.length > 0) {
			this.revisar(this.camino.pop());
		}
		this.titulos = null;
		nodosDe(this.raiz).forEach(n => { n.otro = false; });
		this.paso('fusion.fin', { raiz: this.raiz, total: this.tamano(), largo: caminoDerecho(this.raiz).length }, { encontrado: [this.raiz] });
	}

	/** Devuelve cuál de los dos trozos tiene la raíz menor: 0 o 1. */
	elegirMenor() {
		const [uno, otro] = this.trozos;
		const cual = otro.v < uno.v ? 1 : 0;
		const marcas = { comparando: [uno, otro] };
		this.contar('comparaciones');
		if (uno.v === otro.v) {
			this.paso('compara.empate', { uno, otro }, marcas);
		}
		else {
			this.paso('compara', { uno, otro, menor: this.trozos[cual], mayor: this.trozos[1 - cual] }, marcas, { respuesta: cual });
		}
		return cual;
	}

	/** La raíz de un trozo pasa a la unión; del trozo queda solo su lado derecho. */
	colgar(cual) {
		const nodo = this.trozos[cual];
		const padre = this.camino.at(-1);
		const { der } = nodo;
		nodo.der = null;
		nodo.d = null;
		this.trozos[cual] = der;
		this.engancharAbajo(nodo);
		this.camino.push(nodo);
		const clave = `${padre ? 'cuelga' : 'arriba'}.${der ? 'conDerecho' : 'sinDerecho'}`;
		this.paso(clave, { nodo, padre, der }, { activo: [nodo] });
	}

	colgarResto() {
		const resto = this.trozos[0] || this.trozos[1];
		const padre = this.camino.at(-1);
		this.trozos = [null, null];
		this.engancharAbajo(resto);
		this.paso('resto', { resto, padre }, { activo: [resto] });
	}

	/** Engancha un nodo al final del camino derecho de la unión. */
	engancharAbajo(nodo) {
		const ultimo = this.camino.at(-1);
		if (ultimo) {
			ultimo.der = nodo;
		}
		else {
			this.raiz = nodo;
		}
		this.contar('enlaces');
	}

	/** A la vuelta: el lado corto, a la derecha, y la distancia al día. */
	revisar(nodo) {
		const { izq, der } = nodo;
		const datos = { nodo, izq, der, dIzq: distancia(izq), dDer: distancia(der) };
		const marcas = { activo: [nodo], comparando: [izq, der].filter(Boolean) };
		if (datos.dIzq >= datos.dDer) {
			nodo.d = datos.dDer + 1;
			this.paso('vuelta.deja', { ...datos, d: nodo.d }, marcas, { respuesta: 1 });
			return;
		}
		this.paso(izq ? 'vuelta.cambia' : 'vuelta.sinIzquierdo', datos, marcas, { respuesta: 0 });
		nodo.izq = der;
		nodo.der = izq;
		nodo.d = distancia(nodo.der) + 1;
		this.contar('intercambios');
		this.paso(izq ? 'vuelta.cambiados' : 'vuelta.pasa', { nodo, hijo: der, d: nodo.d }, { activo: [nodo] });
	}

	// ---- Piezas -----------------------------------------------------------------

	nodo(v) {
		return { id: this.id(), v, d: 1, izq: null, der: null, otro: false };
	}

	/** El otro montículo llega ya hecho: se construye sin contarlo. */
	montar(valores) {
		return valores.map(v => this.nodo(v)).reduce(fusionarCallando, null);
	}

	caben(cuantos) {
		const hay = this.tamano();
		if (hay + cuantos <= MAXIMO) {
			return true;
		}
		this.paso(hay === MAXIMO ? 'lleno' : 'lleno.unir', { maximo: MAXIMO, hay, llegan: cuantos });
		return false;
	}

	// ---- Consultas ----------------------------------------------------------------

	/** Las raíces de todo lo que hay ahora, también a mitad de una fusión. */
	raices() {
		return [this.raiz, ...this.trozos].filter(Boolean);
	}

	nodos() {
		return this.raices().flatMap(nodosDe);
	}

	tamano() {
		return this.nodos().length;
	}

	describir() {
		const raices = this.raices();
		if (raices.length === 0) {
			return 'Montículo izquierdista vacío.';
		}
		const lados = n => [n.izq && `a la izquierda ${decir(n.izq)}`, n.der && `a la derecha ${decir(n.der)}`].filter(Boolean);
		const decir = n => `${n.v}${lados(n).length ? ` (${lados(n).join('; ')})` : ''}`;
		const partes = raices.map(decir).join('. Aparte, ');
		return `${raices.length > 1 ? 'Fusión a medias' : 'Montículo izquierdista'}, desde la raíz: ${partes}.`;
	}
}

function fusionarCallando(a, b) {
	if (!a || !b) {
		return a || b;
	}
	const arriba = b.v < a.v ? b : a;
	arriba.der = arriba === b ? fusionarCallando(a, b.der) : fusionarCallando(a.der, b);
	if (distancia(arriba.izq) < distancia(arriba.der)) {
		[arriba.izq, arriba.der] = [arriba.der, arriba.izq];
	}
	arriba.d = distancia(arriba.der) + 1;
	return arriba;
}

/** La distancia anotada; un hueco cuenta 0. */
const distancia = nodo => (nodo ? nodo.d : 0);

/** La distancia que de verdad le toca, medida sobre los enlaces. */
export const medirDistancia = nodo => (nodo ? 1 + Math.min(medirDistancia(nodo.izq), medirDistancia(nodo.der)) : 0);

/** El nodo y todos los que cuelgan de él. */
export const nodosDe = nodo => (nodo ? [nodo, ...nodosDe(nodo.izq), ...nodosDe(nodo.der)] : []);

export const caminoDerecho = nodo => (nodo ? [nodo, ...caminoDerecho(nodo.der)] : []);

export const altura = nodo => (nodo ? 1 + Math.max(altura(nodo.izq), altura(nodo.der)) : 0);
