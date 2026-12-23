import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAXIMO = 31;

/**
 * Montículo binomial de mínimos. En la posición k de «arboles» está la raíz del
 * árbol de orden k (2^k nodos), o null: son las cifras del tamaño en binario.
 * Por eso juntar dos montículos es sumar dos números.
 */
export class MonticuloBinomial extends Modelo {
	crear() {
		this.arboles = [];
		this.tamano = 0;
		// Solo mientras se suma: el otro montículo, el árbol que se lleva a la
		// columna siguiente y las cifras escritas hasta ahora.
		this.otro = null;
		this.acarreo = null;
		this.suma = null;
	}

	// ---- Operaciones ----------------------------------------------------------

	insertar({ valor }) {
		if (!this.caben(1)) {
			return;
		}
		const nuevo = this.nodo(valor);
		this.abrirSuma([nuevo], 1, ['había', 'llega']);
		this.paso('insertar.llega', { valor: nuevo.dato }, { nuevo: [nuevo.dato] });
		this.sumar();
	}

	unir({ valores }) {
		if (!this.caben(valores.length)) {
			return;
		}
		this.abrirSuma(this.montar(valores), valores.length, ['este', 'el otro']);
		this.paso('unir.llega', { cuantos: valores.length, binario: enBinario(valores.length) });
		this.sumar();
	}

	consultar() {
		if (this.tamano === 0) {
			this.paso('vacio');
			return;
		}
		const raiz = this.arboles[this.buscarMinimo()];
		if (this.cuenta.comparaciones) {
			this.paso('consultar.fin', { raiz: raiz.dato, veces: this.cuenta.comparaciones }, { encontrado: [raiz.dato] });
		}
	}

	extraer() {
		if (this.tamano === 0) {
			this.paso('vacio');
			return;
		}
		const orden = this.buscarMinimo();
		const { dato } = this.arboles[orden];
		this.paso('extraer.sale', { raiz: dato, orden }, { borrar: [dato] });
		this.quitarRaiz(orden);
	}

	disminuir({ valor, nuevo }) {
		const camino = this.caminoDesde(valor);
		if (!camino) {
			this.paso('noEsta', { valor });
			return;
		}
		const { dato } = camino[0];
		if (nuevo >= valor) {
			this.paso('disminuir.noMenor', { valor: dato, nuevo }, { activo: [dato] });
			return;
		}
		dato.v = nuevo;
		if (camino.length === 1) {
			this.paso('disminuir.enRaiz', { antes: valor, valor: dato }, { encontrado: [dato] });
			return;
		}
		this.paso('disminuir.cambia', { antes: valor, valor: dato }, { activo: [dato] });
		for (let i = 1; i < camino.length; i++) {
			const [hijo, padre] = [camino[i - 1], camino[i]];
			const marcas = { comparando: [dato, padre.dato] };
			this.contar('comparaciones');
			if (dato.v >= padre.dato.v) {
				this.paso('subir.para', { valor: dato, padre: padre.dato }, marcas, { respuesta: 1 });
				return;
			}
			this.paso('subir.gana', { valor: dato, padre: padre.dato }, marcas, { respuesta: 0 });
			this.intercambiar(hijo, padre);
			this.paso('subir.cambio', { valor: dato, padre: hijo.dato }, { activo: [dato] });
		}
		this.paso('subir.raiz', { valor: dato }, { encontrado: [dato] });
	}

	/** Como en los libros: bajarlo a −∞ para que llegue a la raíz, y sacarla. Si ya es raíz, sale sin más. */
	eliminar({ valor }) {
		const camino = this.caminoDesde(valor);
		if (!camino) {
			this.paso('noEsta', { valor });
			return;
		}
		const { dato } = camino[0];
		const orden = this.arboles.indexOf(camino.at(-1));
		if (camino.length === 1) {
			this.paso('eliminar.raiz', { valor: dato, orden }, { borrar: [dato] });
			this.quitarRaiz(orden);
			return;
		}
		dato.v = -Infinity;
		this.paso('eliminar.infinito', { valor, infinito: dato }, { activo: [dato] });
		for (let i = 1; i < camino.length; i++) {
			this.contar('comparaciones');
			this.intercambiar(camino[i - 1], camino[i]);
			this.paso('eliminar.sube', { infinito: dato, padre: camino[i - 1].dato }, { activo: [dato] });
		}
		this.paso('eliminar.sale', { infinito: dato, valor: { texto: valor }, orden }, { borrar: [dato] });
		this.quitarRaiz(orden);
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Buscar y quitar el mínimo ----------------------------------------------

	/** Mira todas las raíces y devuelve el orden del árbol que tiene la menor. */
	buscarMinimo() {
		const [primero, ...resto] = this.arboles.map((raiz, k) => (raiz ? k : -1)).filter(k => k >= 0);
		let mejor = primero;
		const dato = k => this.arboles[k].dato;
		if (resto.length === 0) {
			this.paso('minimo.unico', { raiz: dato(mejor) }, { encontrado: [dato(mejor)] });
			return mejor;
		}
		this.paso('minimo.empieza', { raiz: dato(mejor) }, { activo: [dato(mejor)] });
		for (const k of resto) {
			this.contar('comparaciones');
			const [raiz, candidato] = [dato(k), dato(mejor)];
			const gana = raiz.v < candidato.v;
			this.paso(gana ? 'minimo.gana' : 'minimo.sigue', { raiz, candidato }, gana ? { activo: [raiz], comparando: [candidato] } : { activo: [candidato], comparando: [raiz] });
			mejor = gana ? k : mejor;
		}
		return mejor;
	}

	/** Quita la raíz del árbol de orden k. Sus hijos son otro montículo: se suma. */
	quitarRaiz(k) {
		const raiz = this.arboles[k];
		const sale = { texto: raiz.dato.v };
		// Los hijos van del orden mayor al menor; aquí se guardan al revés.
		const hijos = [...raiz.hijos].reverse();
		this.arboles[k] = null;
		this.tamano -= 2 ** k;
		if (this.tamano > 0 && k > 0) {
			this.abrirSuma(hijos, 2 ** k - 1, ['resto', 'hijos']);
			this.paso(k === 1 ? 'quitar.unHijo' : 'quitar.hijos', { sale, hijos: enumerar(raiz.hijos.map(h => h.hijos.length)) });
			this.sumar();
			return;
		}
		if (k > 0) {
			this.arboles = hijos;
			this.tamano = 2 ** k - 1;
			this.paso('quitar.soloHijos', { sale });
		}
		else {
			this.paso(this.tamano === 0 ? 'quitar.ultimo' : 'quitar.sinHijos', { sale });
		}
		this.terminar();
	}

	// ---- La suma ----------------------------------------------------------------

	/** Pone el otro montículo al lado de este y prepara las cifras. */
	abrirSuma(arboles, cuantos, titulos) {
		const total = this.tamano + cuantos;
		const columnas = enBinario(total).length;
		const cifras = n => Array.from({ length: columnas }, (_, k) => (n >> k) & 1);
		this.otro = arboles;
		this.suma = {
			columnas, total, titulos, cuantos: [this.tamano, cuantos],
			cifras: [cifras(this.tamano), cifras(cuantos)], llevadas: Array(columnas).fill(null), resultado: Array(columnas).fill(null)
		};
	}

	/** De la columna de orden 0 en adelante, como una suma escrita. */
	sumar() {
		let k = 0;
		while (this.acarreo || this.otro.some(Boolean)) {
			const aqui = [this.arboles[k], this.otro[k], this.acarreo].filter(Boolean);
			if (aqui.length >= 2) {
				this.chocar(k, aqui);
				k++;
			}
			else if (this.acarreo) {
				const [raiz] = aqui;
				this.asentar(k, raiz);
				this.paso('suma.llevada', { raiz: raiz.dato, orden: k }, { encontrado: [raiz.dato] });
				k++;
			}
			else {
				k = this.pasarSinChoque(k);
			}
		}
		this.tamano = this.suma.total;
		this.terminar();
		this.paso('suma.fin', { total: this.tamano, binario: enBinario(this.tamano) });
	}

	/** Dos o tres árboles del mismo orden: dos se unen y, si hay un tercero, se queda. */
	chocar(k, aqui) {
		const [uno, dos] = aqui;
		const queda = aqui[2] || null;
		const [arriba, abajo] = uno.dato.v <= dos.dato.v ? [uno, dos] : [dos, uno];
		const datos = { orden: k, uno: uno.dato, dos: dos.dato, arriba: arriba.dato };
		const marcas = { comparando: [uno.dato, dos.dato] };
		this.contar('comparaciones');
		if (queda) {
			this.paso('choque.tres', { ...datos, queda: queda.dato }, { ...marcas, encontrado: [queda.dato] }, { respuesta: 0 });
		}
		else if (uno.dato.v === dos.dato.v) {
			this.paso('choque.empate', datos, marcas);
		}
		else {
			this.paso('choque.dos', datos, marcas, { respuesta: arriba === uno ? 0 : 1 });
		}
		this.acarreo = this.enlazar(arriba, abajo);
		this.contar('uniones');
		this.asentar(k, queda, this.acarreo);
		this.paso('choque.une', { arriba: arriba.dato, abajo: abajo.dato, orden: k, siguiente: k + 1 }, { activo: [arriba.dato] });
	}

	/** Deja en la columna k su árbol definitivo (o ninguno) y escribe la cifra. */
	asentar(k, raiz, llevado = null) {
		this.arboles[k] = raiz;
		this.otro[k] = null;
		this.acarreo = llevado;
		this.suma.resultado[k] = raiz ? 1 : 0;
		if (llevado) {
			this.suma.llevadas[k + 1] = 1;
		}
		else if (!this.otro.some(Boolean)) {
			// No queda nada que sumar: las demás cifras no cambian.
			for (let i = k + 1; i < this.suma.columnas; i++) {
				this.suma.resultado[i] = this.arboles[i] ? 1 : 0;
			}
		}
	}

	/** Las columnas seguidas con un árbol o ninguno se resuelven de una vez. */
	pasarSinChoque(desde) {
		const movidos = [];
		let k = desde;
		for (; this.otro.some(Boolean) && !(this.arboles[k] && this.otro[k]); k++) {
			if (this.otro[k]) {
				movidos.push(this.otro[k].dato);
			}
			this.asentar(k, this.arboles[k] || this.otro[k] || null);
		}
		const ordenes = Array.from({ length: k - desde }, (_, i) => desde + i);
		this.paso(ordenes.length === 1 ? 'suma.sinChoque' : 'suma.sinChoques', { ordenes: enumerar(ordenes) }, { encontrado: movidos });
		return k;
	}

	/** Cuelga un árbol de otro del mismo orden: sale uno del orden siguiente. */
	enlazar(arriba, abajo) {
		arriba.hijos.unshift(abajo);
		return arriba;
	}

	terminar() {
		this.otro = null;
		this.acarreo = null;
		this.suma = null;
		while (this.arboles.length > 0 && !this.arboles.at(-1)) {
			this.arboles.pop();
		}
	}

	// ---- Piezas -----------------------------------------------------------------

	nodo(v) {
		return { id: this.id(), dato: this.dato(v), hijos: [] };
	}

	caben(cuantos) {
		const si = this.tamano + cuantos <= MAXIMO;
		if (!si) {
			this.paso(this.tamano === MAXIMO ? 'lleno' : 'lleno.unir', { maximo: MAXIMO, hay: this.tamano, llegan: cuantos });
		}
		return si;
	}

	/** Construye otro montículo sin contarlo: cada valor se inserta y se acarrea. */
	montar(valores) {
		const arboles = [];
		for (const v of valores) {
			let arbol = this.nodo(v);
			let k = 0;
			for (; arboles[k]; k++) {
				const otro = arboles[k];
				arbol = otro.dato.v <= arbol.dato.v ? this.enlazar(otro, arbol) : this.enlazar(arbol, otro);
				arboles[k] = null;
			}
			arboles[k] = arbol;
		}
		return arboles;
	}

	/** Se cambian los valores, no los nodos: la forma del árbol no se toca. */
	intercambiar(a, b) {
		[a.dato, b.dato] = [b.dato, a.dato];
		this.contar('intercambios');
	}

	/** El nodo con ese valor y sus antepasados hasta la raíz, o null. */
	caminoDesde(valor) {
		const buscar = nodo => {
			if (nodo.dato.v === valor) {
				return [nodo];
			}
			for (const hijo of nodo.hijos) {
				const camino = buscar(hijo);
				if (camino) {
					return [...camino, nodo];
				}
			}
			return null;
		};
		for (const raiz of this.arboles.filter(Boolean)) {
			const camino = buscar(raiz);
			if (camino) {
				return camino;
			}
		}
		return null;
	}

	// ---- Consultas ----------------------------------------------------------------

	/** Todas las raíces que hay ahora, también a mitad de una suma. */
	raices() {
		return [...this.arboles, ...(this.otro || []), this.acarreo].filter(Boolean);
	}

	valores() {
		return this.raices().flatMap(raiz => nodosDe(raiz).map(n => n.dato.v));
	}

	describir() {
		const raices = this.raices();
		if (raices.length === 0) {
			return 'Montículo binomial vacío.';
		}
		const decir = n => `${n.dato.v}${n.hijos.length ? ` (${n.hijos.map(decir).join(', ')})` : ''}`;
		const cuantos = this.valores().length;
		return `Valores: ${cuantos}, en binario ${enBinario(cuantos)}. ${raices.map(r => `Árbol de orden ${r.hijos.length}: ${decir(r)}.`).join(' ')}`;
	}
}

export const enBinario = n => n.toString(2);

/** El nodo y todos los que cuelgan de él. */
export const nodosDe = nodo => [nodo, ...nodo.hijos.flatMap(nodosDe)];
