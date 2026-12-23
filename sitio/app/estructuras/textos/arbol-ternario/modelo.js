import { Modelo } from '../../../nucleo/modelo.js';
import { MAX_PALABRAS, compararLetras, entreComillas, leer } from '../../_comun/palabras.js';

/** Las tres salidas de cada nodo, en orden alfabético. */
export const SALIDAS = ['menor', 'igual', 'mayor'];

const LETRAS_DEL_ALFABETO = 27;

const nombre = nodo => entreComillas(nodo.v, nodo.id);

/**
 * Cada nodo guarda una letra: { id, v, fin, menor, igual, mayor }. Por menor y
 * por mayor cuelgan otras letras para el mismo sitio de la palabra; por igual,
 * las letras del sitio siguiente.
 */
export class ArbolTernario extends Modelo {
	crear() {
		this.raiz = null;
		this.cuantas = 0;
		this.soltar();
	}

	/** Nace encima de la letra de la cinta a la que corresponde. */
	nodo(letra) {
		return { id: this.id(), v: letra.v, fin: false, menor: null, igual: null, mayor: null, desde: letra.id };
	}

	// ---- La palabra con la que se trabaja ---------------------------------------

	empezar(palabra, titulo = 'Palabra') {
		this.titulo = titulo;
		this.palabra = [...palabra].map(letra => this.dato(letra));
		this.leidas = 0;
		this.acertados = [];
		this.actual = this.raiz;
	}

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.titulo = null;
		this.palabra = null;
		this.leidas = 0;
		this.acertados = [];
		this.actual = null;
		this.hueco = null;
		this.zona = null;
		this.apuntadas = null;
		this.vacias = false;
		this.balance = null;
	}

	get escrita() {
		return entreComillas(leer(this.palabra));
	}

	/** La letra de la cinta que toca comparar. */
	get letra() {
		return this.palabra[this.leidas];
	}

	/** El enlace que no lleva a ninguna parte. */
	get enlaceVacio() {
		return `${this.hueco.nodo.id}.${this.hueco.salida}`;
	}

	/** Falta sitio para otra palabra. Volver a guardar una que ya está sí se puede. */
	noCabe(palabra) {
		if (this.cuantas < MAX_PALABRAS || this.palabras().includes(palabra)) {
			return false;
		}
		this.paso('lleno', { maximo: MAX_PALABRAS });
		return true;
	}

	estaVacio() {
		if (!this.raiz) {
			this.paso('vacio');
		}
		return !this.raiz;
	}

	// ---- Bajar comparando ---------------------------------------------------------

	/**
	 * Sigue la palabra desde la raíz. Devuelve true si acierta todas las letras;
	 * si no, deja en this.hueco la salida vacía a la que ha llegado.
	 */
	bajar(preguntar = false) {
		while (!this.hueco) {
			const salida = this.comparar(preguntar);
			if (this.leidas === this.palabra.length) {
				return true;
			}
			this.actual = this.actual[salida];
		}
		return false;
	}

	/** Compara la letra que toca con la del nodo y elige salida. Solo se avanza en la palabra si coinciden. */
	comparar(preguntar) {
		const { actual, letra, acertados } = this;
		const orden = Math.sign(compararLetras(letra.v, actual.v)) + 1;
		const salida = SALIDAS[orden];
		this.contar('comparaciones');
		if (salida === 'igual') {
			this.leidas++;
			this.acertados = [...acertados, actual];
		}
		const ultima = this.leidas === this.palabra.length;
		if (!ultima && !actual[salida]) {
			this.hueco = { nodo: actual, salida };
		}
		const datos = { letra: nombre(letra), nodo: nombre(actual), palabra: this.escrita };
		const extra = preguntar ? { respuesta: orden } : {};
		const enlace = `${actual.id}.${salida}`;
		if (ultima) {
			this.paso('bajar.ultima', datos, { visitado: acertados, activo: [actual] }, extra);
		}
		else if (salida === 'igual') {
			this.paso('bajar.igual', { ...datos, siguiente: nombre(this.letra) }, { visitado: acertados, activo: [actual, enlace, this.letra] }, extra);
		}
		else {
			this.paso(`bajar.${salida}`, datos, { visitado: acertados, comparando: [actual, letra], activo: [enlace] }, extra);
		}
		return salida;
	}

	// ---- Insertar -------------------------------------------------------------------

	insertar({ palabra }) {
		if (this.noCabe(palabra)) {
			return;
		}
		this.empezar(palabra);
		if (!this.raiz) {
			this.raiz = this.colgar(null);
			this.paso('insertar.primera', { letra: nombre(this.raiz), palabra: this.escrita }, { nuevo: [this.raiz] });
			this.colgarResto();
		}
		else {
			this.paso('insertar.inicio', { palabra: this.escrita, letra: nombre(this.letra) }, { activo: [this.raiz, this.letra] });
			if (!this.bajar(true)) {
				this.colgarEnHueco();
				this.colgarResto();
			}
		}
		this.marcarFin();
		this.soltar();
	}

	/** Un nodo nuevo para la letra que toca, colgado de una salida de otro. */
	colgar(padre, salida) {
		const nuevo = this.nodo(this.letra);
		if (padre) {
			padre[salida] = nuevo;
		}
		this.leidas++;
		this.acertados = [...this.acertados, nuevo];
		this.actual = nuevo;
		this.contar('creados');
		return nuevo;
	}

	colgarEnHueco() {
		const { nodo, salida } = this.hueco;
		const antes = this.acertados;
		this.hueco = null;
		const nuevo = this.colgar(nodo, salida);
		this.paso('insertar.crea', { letra: nombre(nuevo) }, { visitado: antes, nuevo: [nuevo] });
	}

	/** Detrás de un nodo recién creado no hay nada: el resto de las letras va seguido. */
	colgarResto() {
		if (this.leidas === this.palabra.length) {
			return;
		}
		const antes = this.acertados;
		const resto = entreComillas(leer(this.palabra.slice(this.leidas)));
		while (this.leidas < this.palabra.length) {
			this.colgar(this.actual, 'igual');
		}
		this.paso('insertar.resto', { resto }, { visitado: antes, nuevo: this.acertados.slice(antes.length) });
	}

	marcarFin() {
		const { actual } = this;
		const datos = { nodo: nombre(actual), palabra: this.escrita };
		const marcas = { visitado: this.acertados.slice(0, -1), encontrado: [actual] };
		if (actual.fin) {
			this.paso('insertar.repetida', datos, marcas, { respuesta: 1 });
			return;
		}
		actual.fin = true;
		this.cuantas++;
		if (this.cuenta.creados > 0) {
			this.paso('insertar.marca', datos, marcas);
		}
		else {
			this.paso('insertar.soloMarca', datos, marcas, { respuesta: 0 });
		}
	}

	// ---- Buscar ---------------------------------------------------------------------

	buscar({ palabra }) {
		if (this.estaVacio()) {
			return;
		}
		this.empezar(palabra);
		this.paso('buscar.inicio', { palabra: this.escrita, letra: nombre(this.letra) }, { activo: [this.raiz, this.letra] });
		if (this.encontrar(true)) {
			const datos = { nodo: nombre(this.actual), palabra: this.escrita, letras: this.palabra.length, veces: this.cuenta.comparaciones };
			this.paso('buscar.si', datos, { visitado: this.acertados.slice(0, -1), encontrado: [this.actual] }, { respuesta: 0 });
		}
		this.soltar();
	}

	/** Llega al nodo donde termina la palabra. Si no está guardada, lo cuenta y devuelve false. */
	encontrar(preguntar) {
		if (!this.bajar(preguntar)) {
			this.paso('buscar.falta', { palabra: this.escrita }, { visitado: this.acertados, activo: [this.enlaceVacio] });
			return false;
		}
		if (!this.actual.fin) {
			this.paso('buscar.prefijo', { nodo: nombre(this.actual), palabra: this.escrita }, { visitado: this.acertados.slice(0, -1), activo: [this.actual] }, { respuesta: 1 });
			return false;
		}
		return true;
	}

	// ---- Leer palabras en orden -------------------------------------------------------

	/**
	 * Las palabras que hay desde un nodo, por orden alfabético: lo menor, el propio
	 * nodo, lo que sigue por igual y lo mayor. Cada palabra es la lista de los nodos
	 * de sus letras; los que solo se cruzan de camino no cuentan.
	 */
	leerDesde(nodo, antes = []) {
		if (!nodo) {
			return [];
		}
		const letras = [...antes, nodo];
		return [
			...this.leerDesde(nodo.menor, antes),
			...(nodo.fin ? [letras] : []),
			...this.leerDesde(nodo.igual, letras),
			...this.leerDesde(nodo.mayor, antes)
		];
	}

	autocompletar({ palabra }) {
		if (this.estaVacio()) {
			return;
		}
		this.empezar(palabra, 'Prefijo');
		this.paso('completar.inicio', { palabra: this.escrita, letra: nombre(this.letra) }, { activo: [this.raiz, this.letra] });
		if (this.bajar()) {
			this.apuntarTodas();
			this.terminarDeCompletar();
		}
		else {
			this.paso('completar.falta', { palabra: this.escrita }, { visitado: this.acertados, activo: [this.enlaceVacio] });
		}
		this.soltar();
	}

	/** Sin nada colgando por igual no hay recuadro: la única palabra es el propio prefijo. */
	terminarDeCompletar() {
		const datos = { palabra: this.escrita, cuantas: this.apuntadas.length };
		if (this.zona) {
			this.paso('completar.fin', datos);
			return;
		}
		const nodo = this.acertados.at(-1);
		this.paso('completar.sola', { ...datos, nodo: nombre(nodo) }, { activo: [nodo] });
	}

	/** Las que empiezan por el prefijo: él mismo, si tiene marca, y lo que sigue por igual. */
	apuntarTodas() {
		const prefijo = this.acertados;
		const nodo = prefijo.at(-1);
		const propias = nodo.fin ? [prefijo] : [];
		const siguen = this.leerDesde(nodo.igual, prefijo);
		if (siguen.length > 0) {
			this.zona = nodo.igual;
			this.paso('completar.zona', { nodo: nombre(nodo), palabra: this.escrita }, { visitado: prefijo.slice(0, -1), activo: [nodo, `${nodo.id}.igual`] });
		}
		this.apuntar([...propias, ...siguen], nodo.fin);
	}

	listar() {
		if (this.estaVacio()) {
			return;
		}
		this.paso('listar.inicio', {}, { activo: [this.raiz] });
		this.apuntar(this.leerDesde(this.raiz));
		this.paso('listar.fin', { cuantas: this.cuantas });
		this.soltar();
	}

	/** Apunta cada palabra y dice cómo se llega a ella desde la anterior. */
	apuntar(palabras, empiezaPorPrefijo = false) {
		this.apuntadas = [];
		palabras.forEach((letras, i) => {
			const fin = letras.at(-1);
			this.acertados = letras;
			this.apuntadas.push({ id: `s${fin.id}`, v: leer(letras), desde: `/${fin.id}` });
			const siguiente = palabras[i + 1];
			const datos = { palabra: entreComillas(leer(letras), fin.id), otra: siguiente ? entreComillas(leer(siguiente)) : '', nodo: nombre(fin) };
			const marcas = { visitado: letras.slice(0, -1), encontrado: [fin] };
			if (i === 0) {
				this.paso(empiezaPorPrefijo ? 'completar.propia' : 'completar.primera', datos, marcas);
				return;
			}
			const anterior = palabras[i - 1];
			const distinta = anterior.findIndex((n, k) => n !== letras[k]);
			const extra = siguiente ? this.elegirEntre(i) : {};
			if (distinta < 0) {
				this.paso('completar.sigue', { ...datos, anterior: nombre(anterior.at(-1)) }, marcas, extra);
			}
			else {
				this.paso('completar.vuelve', { ...datos, anterior: nombre(anterior[distinta]), letra: nombre(letras[distinta]) }, marcas, extra);
			}
		});
	}

	/** La respuesta buena no va siempre en el mismo sitio. */
	elegirEntre(i) {
		return { respuesta: { correcta: i % 2, opciones: i % 2 ? ['{otra}', '{palabra}'] : ['{palabra}', '{otra}'] } };
	}

	// ---- Eliminar ---------------------------------------------------------------------

	eliminar({ palabra }) {
		if (this.estaVacio()) {
			return;
		}
		this.empezar(palabra);
		this.paso('eliminar.inicio', { palabra: this.escrita, letra: nombre(this.letra) }, { activo: [this.raiz, this.letra] });
		if (this.encontrar(false)) {
			this.actual.fin = false;
			this.cuantas--;
			this.paso('eliminar.marca', { nodo: nombre(this.actual) }, { visitado: this.acertados.slice(0, -1), activo: [this.actual] });
			this.podar();
		}
		this.soltar();
	}

	/** Desde la última letra hacia la primera, quita los nodos por los que ya no pasa ninguna palabra. */
	podar() {
		let seguir = true;
		while (seguir) {
			this.actual = this.acertados.at(-1);
			seguir = this.revisar(this.actual);
		}
	}

	/** Decide qué hacer con un nodo. Devuelve true si hay que mirar también la letra anterior. */
	revisar(nodo) {
		if (nodo.fin || nodo.igual) {
			this.paso(nodo.fin ? 'eliminar.otroFin' : 'eliminar.masLetras', { nodo: nombre(nodo) }, { activo: [nodo] }, { respuesta: 2 });
			return false;
		}
		if (nodo.menor && nodo.mayor) {
			this.relevar(nodo);
			return false;
		}
		const lugar = this.lugarDe(nodo);
		const hijo = nodo.menor || nodo.mayor;
		this.ocupar(lugar, hijo);
		this.contar('borrados');
		this.acertados = this.acertados.slice(0, -1);
		const datos = { nodo: { texto: `«${nodo.v}»` } };
		if (hijo) {
			this.paso('eliminar.sube', { ...datos, hijo: nombre(hijo) }, { activo: [hijo] }, { respuesta: 1 });
			return false;
		}
		if (!lugar.padre) {
			this.paso('eliminar.ultima', datos);
			return false;
		}
		const clave = lugar.salida === 'igual' ? 'eliminar.hoja' : 'eliminar.hojaLado';
		this.paso(clave, { ...datos, padre: nombre(lugar.padre) }, { activo: [lugar.padre] }, { respuesta: 0 });
		return lugar.salida === 'igual';
	}

	/** Cuelgan letras a los dos lados: su sitio lo ocupa la que va justo después en el alfabeto. */
	relevar(nodo) {
		let padre = nodo;
		let relevo = nodo.mayor;
		while (relevo.menor) {
			padre = relevo;
			relevo = relevo.menor;
		}
		this.paso('eliminar.busca', { nodo: nombre(nodo), relevo: nombre(relevo) }, { borrar: [nodo], activo: [relevo] }, { respuesta: 1 });
		const lugar = this.lugarDe(nodo);
		const hija = padre !== nodo && relevo.mayor;
		if (padre !== nodo) {
			padre.menor = relevo.mayor;
			relevo.mayor = nodo.mayor;
		}
		relevo.menor = nodo.menor;
		this.ocupar(lugar, relevo);
		this.contar('borrados');
		this.acertados = this.acertados.slice(0, -1);
		const datos = { nodo: { texto: `«${nodo.v}»` }, relevo: nombre(relevo) };
		if (hija) {
			this.paso('eliminar.relevaDeja', { ...datos, hija: nombre(hija) }, { activo: [relevo, hija] });
		}
		else {
			this.paso('eliminar.releva', datos, { activo: [relevo] });
		}
	}

	/** De qué salida cuelga un nodo. Sin padre, es la raíz. */
	lugarDe(nodo) {
		const padre = this.nodos().find(p => SALIDAS.some(s => p[s] === nodo)) || null;
		return { padre, salida: padre && SALIDAS.find(s => padre[s] === nodo) };
	}

	ocupar({ padre, salida }, nodo) {
		if (padre) {
			padre[salida] = nodo;
		}
		else {
			this.raiz = nodo;
		}
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Salidas vacías ---------------------------------------------------------------

	/** Compara el sitio que se gasta con el de un trie que reserva una salida por letra. */
	contarVacias() {
		if (this.estaVacio()) {
			return;
		}
		const nodos = this.nodos().length;
		const total = nodos * SALIDAS.length;
		const vacias = total - (nodos - 1);
		this.vacias = true;
		this.paso('vacias.aqui', { nodos, total, vacias });
		// El trie necesita los mismos nodos y, además, una raíz sin letra.
		const vaciasTrie = (nodos + 1) * LETRAS_DEL_ALFABETO - nodos;
		this.balance = [{ ...this.dato(vacias), nombre: 'aquí' }, { ...this.dato(vaciasTrie), nombre: 'en un trie' }];
		this.paso('vacias.trie', { letras: LETRAS_DEL_ALFABETO, nodos: nodos + 1, vacias: vaciasTrie });
		this.soltar();
	}

	// ---- Consultas ----------------------------------------------------------------------

	nodos(nodo = this.raiz) {
		return nodo ? [nodo, ...SALIDAS.flatMap(s => this.nodos(nodo[s]))] : [];
	}

	palabras() {
		return this.leerDesde(this.raiz).map(leer);
	}

	describir() {
		if (!this.raiz) {
			return 'Árbol vacío: no hay palabras guardadas.';
		}
		const palabras = this.palabras();
		const guardadas = palabras.length > 0 ? `Palabras guardadas: ${palabras.join(', ')}.` : 'Aún no hay palabras guardadas.';
		return `${guardadas} Nodos: ${this.nodos().length}.`;
	}
}
