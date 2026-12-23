import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 15;

/**
 * Montículo de emparejamiento de mínimos: un solo árbol, con cualquier número de
 * hijos por nodo. Todo se apoya en una idea, unir dos árboles comparando sus raíces.
 */
export class MonticuloEmparejamiento extends Modelo {
	crear() {
		this.raiz = null;
		// Solo durante una operación: los árboles que aún no están unidos, el
		// letrero que llevan y por dónde va la pasada.
		this.sueltos = [];
		this.letrero = null;
		this.pasada = null;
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
		this.apartar([nuevo], 'llega');
		this.paso('insertar.llega', { valor: nuevo }, { nuevo: [nuevo] });
		this.unirConRaiz({ preguntar: true });
	}

	unir({ valores }) {
		if (!this.caben(valores.length)) {
			return;
		}
		const otra = this.montar(valores);
		if (!this.raiz) {
			this.raiz = otra;
			this.paso('unir.enVacio', { raiz: otra }, { nuevo: [otra] });
			return;
		}
		this.apartar([otra], 'el otro');
		this.paso('unir.llega', { raiz: otra }, { nuevo: [otra] });
		this.unirConRaiz({ preguntar: true });
	}

	consultar() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.paso('consultar', { raiz: this.raiz }, { encontrado: [this.raiz] });
	}

	extraer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.paso('extraer.sale', { raiz: this.raiz }, { borrar: [this.raiz] });
		this.quitarRaiz();
	}

	disminuir({ valor, nuevo }) {
		const { nodo, padre } = this.buscar(valor);
		if (!nodo) {
			this.paso('noEsta', { valor });
			return;
		}
		if (nuevo >= valor) {
			this.paso('disminuir.noMenor', { valor: nodo, nuevo }, { activo: [nodo] });
			return;
		}
		nodo.v = nuevo;
		if (!padre) {
			this.paso('disminuir.enRaiz', { antes: valor, valor: nodo }, { encontrado: [nodo] });
			return;
		}
		this.paso('disminuir.cambia', { antes: valor, valor: nodo }, { activo: [nodo] });
		this.cortar(nodo, padre);
		this.paso(nodo.hijos.length ? 'disminuir.corta' : 'disminuir.cortaSolo', { valor: nodo, padre }, { activo: [nodo] }, { respuesta: 0 });
		this.unirConRaiz({ preguntar: true });
	}

	/** Se corta su árbol, se junta lo que colgaba de él y se devuelve a la raíz. */
	eliminar({ valor }) {
		const { nodo, padre } = this.buscar(valor);
		if (!nodo) {
			this.paso('noEsta', { valor });
			return;
		}
		if (!padre) {
			this.paso('eliminar.esRaiz', { valor: nodo }, { borrar: [nodo] });
			this.quitarRaiz();
			return;
		}
		this.cortar(nodo, padre);
		this.paso('eliminar.corta', { valor: nodo, padre }, { borrar: [nodo] });
		const sale = { texto: nodo.v };
		const { hijos } = nodo;
		this.apartar(hijos, 'sueltos');
		if (hijos.length === 0) {
			this.recoger();
			this.paso('eliminar.sinHijos', { sale });
			return;
		}
		if (hijos.length === 1) {
			this.paso('eliminar.unHijo', { sale, hijo: hijos[0] }, { activo: [hijos[0]] });
		}
		else {
			this.paso('quitar.hijos', { sale, cuantos: hijos.length });
			this.dosPasadas();
			this.apartar(this.sueltos, 'lo que queda');
			this.paso('eliminar.vuelve', { queda: this.sueltos[0], raiz: this.raiz }, { activo: [this.sueltos[0]] });
		}
		this.unirConRaiz({ preguntar: false });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Sacar la raíz ----------------------------------------------------------

	quitarRaiz() {
		const sale = { texto: this.raiz.v };
		const { hijos } = this.raiz;
		this.raiz = null;
		if (hijos.length === 0) {
			this.paso('quitar.ultimo', { sale });
			return;
		}
		if (hijos.length === 1) {
			this.raiz = hijos[0];
			this.paso('quitar.unHijo', { sale, hijo: this.raiz }, { encontrado: [this.raiz] });
			return;
		}
		const cuantos = hijos.length;
		this.apartar(hijos, 'sueltos');
		this.paso('quitar.hijos', { sale, cuantos });
		this.dosPasadas();
		this.raiz = this.sueltos[0];
		this.recoger();
		this.paso('extraer.fin', { raiz: this.raiz, cuantos, uniones: cuantos - 1 }, { encontrado: [this.raiz] });
	}

	/** Deja un solo árbol en «sueltos», donde había dos o más. */
	dosPasadas() {
		this.primeraPasada();
		if (this.sueltos.length > 1) {
			this.segundaPasada();
		}
		this.pasada = null;
	}

	/** Por parejas, de izquierda a derecha. Cada pareja ocupa después un solo sitio. */
	primeraPasada() {
		let i = 0;
		for (; i + 1 < this.sueltos.length; i++) {
			this.pasada = { cual: 1, hechos: i, pareja: 2 };
			this.enfrentar('primera', i);
		}
		if (i < this.sueltos.length) {
			const solo = this.sueltos[i];
			this.pasada = { cual: 1, hechos: i, pareja: 1 };
			this.paso('primera.impar', { solo }, { frontera: [solo] }, { respuesta: 0 });
		}
	}

	/** De derecha a izquierda: el último va absorbiendo o colgándose de los anteriores. */
	segundaPasada() {
		const [primero, ultimo] = [this.sueltos[0], this.sueltos.at(-1)];
		this.pasada = { cual: 2 };
		this.paso('segunda.empieza', { cuantos: this.sueltos.length, resto: this.sueltos.length - 1, primero, ultimo }, { activo: [ultimo] }, { respuesta: 0 });
		for (let i = this.sueltos.length - 2; i >= 0; i--) {
			this.enfrentar('segunda', i);
		}
	}

	/** Une los árboles sueltos i e i + 1, que son vecinos. */
	enfrentar(nombre, i) {
		const [uno, dos] = this.sueltos.slice(i, i + 2);
		const { gana, pierde } = this.comparar(uno, dos);
		const clave = uno.v === dos.v ? `${nombre}.empate` : `${nombre}.compara`;
		this.paso(clave, { uno, dos, gana }, { comparando: [uno, dos] });
		this.colgar(pierde, gana);
		this.sueltos.splice(i, 2, gana);
		if (this.pasada.cual === 1) {
			this.pasada = { cual: 1, hechos: i + 1, pareja: 0 };
		}
		this.paso(`${nombre}.cuelga`, { gana, pierde }, { activo: [pierde] });
	}

	// ---- Unir dos árboles ---------------------------------------------------------

	/** Une con el montículo el único árbol que está suelto. */
	unirConRaiz({ preguntar }) {
		const [uno, dos] = [this.raiz, this.sueltos[0]];
		const { gana, pierde } = this.comparar(uno, dos);
		const datos = { uno, dos, gana };
		const marcas = { comparando: [uno, dos] };
		if (uno.v === dos.v) {
			this.paso('union.empate', datos, marcas);
		}
		else {
			this.paso('union.compara', datos, marcas, preguntar ? { respuesta: gana === uno ? 0 : 1 } : {});
		}
		const conHijos = pierde.hijos.length > 0;
		this.colgar(pierde, gana);
		this.raiz = gana;
		this.recoger();
		this.paso(conHijos ? 'union.cuelgaCon' : 'union.cuelga', { gana, pierde }, { activo: [pierde] });
	}

	comparar(uno, dos) {
		this.contar('comparaciones');
		return uno.v <= dos.v ? { gana: uno, pierde: dos } : { gana: dos, pierde: uno };
	}

	/** El primer hijo es el único sitio al que se llega sin recorrer a los hermanos. */
	colgar(pierde, gana) {
		gana.hijos.unshift(pierde);
		this.contar('uniones');
	}

	// ---- Piezas -----------------------------------------------------------------

	nodo(v) {
		return { id: this.id(), v, hijos: [] };
	}

	cortar(nodo, padre) {
		padre.hijos.splice(padre.hijos.indexOf(nodo), 1);
		this.apartar([nodo], 'cortado');
	}

	apartar(arboles, letrero) {
		this.sueltos = [...arboles];
		this.letrero = letrero;
	}

	recoger() {
		this.apartar([], null);
	}

	caben(llegan) {
		const hay = this.valores().length;
		if (hay + llegan <= MAXIMO) {
			return true;
		}
		this.paso(hay === MAXIMO ? 'lleno' : 'lleno.unir', { maximo: MAXIMO, hay, llegan });
		return false;
	}

	/** Construye otro montículo sin contarlo, insertando los valores uno a uno. */
	montar(valores) {
		return valores.map(v => this.nodo(v)).reduce((raiz, nuevo) => {
			const [arriba, abajo] = raiz.v <= nuevo.v ? [raiz, nuevo] : [nuevo, raiz];
			arriba.hijos.unshift(abajo);
			return arriba;
		});
	}

	/** El primer nodo con ese valor y su padre (nulo si es la raíz). */
	buscar(valor) {
		const nodos = this.raiz ? nodosDe(this.raiz) : [];
		const nodo = nodos.find(n => n.v === valor) || null;
		return { nodo, padre: nodos.find(n => n.hijos.includes(nodo)) || null };
	}

	// ---- Consultas ----------------------------------------------------------------

	/** Las raíces de todos los árboles que hay ahora, también a mitad de una operación. */
	raices() {
		return this.raiz ? [this.raiz, ...this.sueltos] : this.sueltos;
	}

	valores() {
		return this.raices().flatMap(nodosDe).map(n => n.v);
	}

	describir() {
		const raices = this.raices();
		if (raices.length === 0) {
			return 'Montículo de emparejamiento vacío.';
		}
		const decir = n => `${n.v}${n.hijos.length ? ` (${n.hijos.map(decir).join(', ')})` : ''}`;
		return raices.length === 1 ? `Un árbol, con los hijos entre paréntesis: ${decir(raices[0])}.` : `${raices.length} árboles: ${raices.map(decir).join('; ')}.`;
	}
}

/** El nodo y todos los que cuelgan de él. */
export const nodosDe = nodo => [nodo, ...nodo.hijos.flatMap(nodosDe)];
