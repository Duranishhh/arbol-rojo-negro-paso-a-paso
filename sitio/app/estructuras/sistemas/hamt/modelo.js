import { Modelo } from '../../../nucleo/modelo.js';

export const RAMAS = 4;
export const NIVELES = 3;
export const RESTO = RAMAS ** NIVELES;
export const MAX_CLAVES = 10;

const CASILLA = ['primera', 'segunda', 'tercera', 'cuarta'];
const TROZO = ['primer', 'segundo', 'tercer'];

// En una casilla puede haber una clave { id, v }, una cubeta { id, claves } o un nodo { id, mapa, casillas, camino }.
export const esNodo = x => Boolean(x.mapa);
export const esCubeta = x => Boolean(x.claves);
export const clavesEn = x => (esCubeta(x) ? x.claves : [x]);

/** El hash de una clave, ya partido: tres trozos que valen de 0 a 3. */
export function trozosDe(clave) {
	const hash = clave % RESTO;
	return [Math.floor(hash / 16), Math.floor(hash / 4) % RAMAS, hash % RAMAS];
}

export const enBits = trozo => trozo.toString(2).padStart(2, '0');
const hashEscrito = clave => trozosDe(clave).map(enBits).join(' ');
const unosDelante = (nodo, trozo) => nodo.mapa.slice(0, trozo).filter(Boolean).length;

/** Trie de hash: el hash de la clave dice, trozo a trozo, por qué casilla se baja. */
export class TrieDeHash extends Modelo {
	crear() {
		this.raiz = this.nodoVacio([]);
		this.soltar();
	}

	nodoVacio(camino) {
		return { id: this.id(), mapa: Array(RAMAS).fill(0), casillas: [], camino };
	}

	// ---- Insertar ---------------------------------------------------------------

	insertar({ clave }) {
		if (this.valores().length >= MAX_CLAVES && !this.valores().includes(clave)) {
			this.paso('lleno', { maximo: MAX_CLAVES });
			return;
		}
		this.empezar(clave, 'insertar.inicio');
		while (this.avanzar()) {
			const otra = this.enSuCasilla();
			if (this.buscarEntre(otra)) {
				this.paso('insertar.repetida', { clave: this.encontrada }, { encontrado: [this.encontrada] });
				return this.soltar();
			}
			this.comparar(otra);
			if (hashEscrito(clavesEn(otra)[0].v) === hashEscrito(clave)) {
				this.juntar(otra);
				return this.soltar();
			}
			this.abrirNodo(otra);
		}
		this.ocupar();
		this.soltar();
	}

	/** Pone el hash de la que ya estaba debajo del de la nueva. */
	comparar(otra) {
		const texto = this.otra === otra ? 'insertar.otraVez' : esCubeta(otra) ? 'insertar.ocupadaCubeta' : 'insertar.ocupada';
		this.otra = otra;
		this.paso(texto, { clave: this.clave, otra: this.nombrar(otra), primera: clavesEn(otra)[0] }, { comparando: [this.clave, otra] });
	}

	/** La casilla pasa a enlazar un nodo nuevo, y quien estaba en ella baja a él. */
	abrirNodo(otra) {
		const { actual, trozo } = this;
		// La segunda vez ya se sabe que los hash son distintos: no se vuelve a preguntar.
		const pregunta = actual.casillas.length === 1 && actual !== this.raiz ? {} : { respuesta: 0 };
		const nuevo = this.nodoVacio([...actual.camino, trozo]);
		const suTrozo = trozosDe(clavesEn(otra)[0].v)[this.nivel + 1];
		nuevo.mapa[suTrozo] = 1;
		nuevo.casillas = [otra];
		actual.casillas[unosDelante(actual, trozo)] = nuevo;
		this.entrarEn(nuevo);
		this.contar('creados');
		this.paso('insertar.nodo', { clave: this.clave, otra: this.nombrar(otra), nodo: this.nombrar(nuevo), orden: TROZO[this.nivel], trozo: enBits(suTrozo) }, { nuevo: [nuevo.id], activo: [this.idBit(suTrozo), `otro[${this.nivel}]`] }, pregunta);
	}

	juntar(otra) {
		const datos = { clave: this.clave, otra: this.nombrar(otra) };
		if (esCubeta(otra)) {
			otra.claves.push(this.clave);
			this.paso('insertar.aCubeta', datos, { nuevo: [this.clave] });
			return;
		}
		const { actual, trozo } = this;
		actual.casillas[unosDelante(actual, trozo)] = { id: this.id('c'), claves: [otra, this.clave] };
		this.paso('insertar.cubeta', datos, { nuevo: [this.clave] }, { respuesta: 1 });
	}

	/** El camino está libre: la clave se queda en el nodo actual. */
	ocupar() {
		const { actual, trozo } = this;
		const delante = unosDelante(actual, trozo);
		actual.mapa[trozo] = 1;
		actual.casillas.splice(delante, 0, this.clave);
		this.unida = trozo;
		this.paso('insertar.entra', { clave: this.clave, ...this.sitio(delante) }, { nuevo: [this.clave], activo: [this.idBit(trozo), this.idTrozo()], comparando: this.bitsDelante() }, this.preguntarCasilla(delante));
	}

	// ---- Buscar -----------------------------------------------------------------

	buscar({ clave }) {
		this.empezar(clave, 'buscar.inicio');
		if (this.encontrar()) {
			const enCubeta = esCubeta(this.enSuCasilla());
			this.paso(enCubeta ? 'buscar.enCubeta' : 'buscar.si', { clave: this.encontrada }, { encontrado: [this.encontrada] });
		}
		this.soltar();
	}

	/** Llega hasta la clave. Si no está, lo cuenta y devuelve false. */
	encontrar({ preguntar = true } = {}) {
		if (!this.avanzar()) {
			const { nodo, trozo } = this.sitio();
			this.paso('buscar.sinBit', { clave: this.clave, nodo, trozo }, { activo: [this.idBit(this.trozo), this.idTrozo()] }, preguntar ? { respuesta: 1 } : {});
			return false;
		}
		const otra = this.enSuCasilla();
		if (this.buscarEntre(otra)) {
			return true;
		}
		const pregunta = preguntar && !esCubeta(otra) ? { respuesta: 1 } : {};
		this.paso(esCubeta(otra) ? 'buscar.noCubeta' : 'buscar.otra', { clave: this.clave, otra: this.nombrar(otra) }, { comparando: clavesEn(otra) }, pregunta);
		return false;
	}

	/** Compara la clave con las que hay en la casilla y recuerda cuál es la suya. */
	buscarEntre(ocupante) {
		for (const guardada of clavesEn(ocupante)) {
			this.contar('comparaciones');
			if (guardada.v === this.clave.v) {
				this.encontrada = guardada;
				return true;
			}
		}
		return false;
	}

	// ---- Eliminar ---------------------------------------------------------------

	eliminar({ clave }) {
		this.empezar(clave, 'eliminar.inicio');
		if (this.encontrar({ preguntar: false })) {
			if (esCubeta(this.enSuCasilla())) {
				this.quitarDeCubeta();
			}
			else {
				this.quitarDeCasilla();
				this.recoger();
			}
		}
		this.soltar();
	}

	quitarDeCubeta() {
		const { actual, trozo } = this;
		const cubeta = this.enSuCasilla();
		cubeta.claves = cubeta.claves.filter(d => d !== this.encontrada);
		this.paso('eliminar.deCubeta', { clave: this.clave }, { activo: [cubeta.id] });
		if (cubeta.claves.length === 1) {
			const [otra] = cubeta.claves;
			actual.casillas[unosDelante(actual, trozo)] = otra;
			this.paso('eliminar.cubetaSobra', { otra }, { activo: [otra] });
		}
	}

	quitarDeCasilla() {
		const { actual, trozo } = this;
		actual.casillas.splice(unosDelante(actual, trozo), 1);
		actual.mapa[trozo] = 0;
		this.unida = null;
		this.paso('eliminar.quita', { clave: this.clave, ...this.sitio() }, { activo: [this.idBit(trozo)] });
	}

	/** Un nodo con una sola clave (o cubeta) sobra: lo que guarda sube a su padre. */
	recoger() {
		while (this.actual !== this.raiz && this.actual.casillas.length === 1 && !esNodo(this.actual.casillas[0])) {
			const sobra = this.actual;
			const [otra] = sobra.casillas;
			this.camino.pop();
			const { actual, trozo } = this;
			actual.casillas[unosDelante(actual, trozo)] = otra;
			this.paso('eliminar.sube', { nodo: { texto: this.nombrar(sobra).texto }, padre: this.nombrar(actual), otra: this.nombrar(otra) }, { activo: [otra] }, { respuesta: 0 });
		}
		const { actual } = this;
		const datos = { nodo: this.nombrar(actual), n: actual.casillas.length };
		if (actual === this.raiz) {
			this.paso('eliminar.raiz', datos, { activo: [actual.id] });
		}
		else if (actual.casillas.length > 1) {
			this.paso('eliminar.queda', datos, { activo: [actual.id] });
		}
		else {
			this.paso('eliminar.enlace', datos, { activo: [actual.id] }, { respuesta: 1 });
		}
	}

	vaciar() {
		this.raiz = this.nodoVacio([]);
		this.paso('vaciar');
	}

	// ---- Recorrer el camino del hash ----------------------------------------------

	empezar(clave, texto) {
		this.clave = this.dato(clave);
		this.camino = [];
		this.entrarEn(this.raiz);
		this.paso(texto, { clave: this.clave, resto: clave % RESTO, hash: hashEscrito(clave) }, { activo: [this.clave] });
	}

	soltar() {
		this.clave = null;
		this.otra = null;
		this.encontrada = null;
		this.camino = [];
		this.unida = null;
	}

	get actual() {
		return this.camino.at(-1);
	}

	get nivel() {
		return this.camino.length - 1;
	}

	/** El trozo del hash que toca leer en el nodo actual. */
	get trozo() {
		return trozosDe(this.clave.v)[this.nivel];
	}

	entrarEn(nodo) {
		this.camino.push(nodo);
		this.unida = null;
		this.contar('mirados');
	}

	enSuCasilla() {
		return this.actual.casillas[unosDelante(this.actual, this.trozo)];
	}

	/** Baja de nodo en nodo. Devuelve true al dar con algo que no es un nodo, y false si el camino se corta. */
	avanzar() {
		while (this.actual.mapa[this.trozo]) {
			this.localizar();
			const hay = this.enSuCasilla();
			if (!esNodo(hay)) {
				return true;
			}
			this.entrarEn(hay);
			this.paso('bajar', { nodo: this.nombrar(hay), orden: TROZO[this.nivel], trozo: enBits(this.trozo) }, { activo: [hay.id, this.idTrozo()] });
		}
		return false;
	}

	/** El bit es 1: los unos que tiene delante dicen cuál es su casilla. */
	localizar() {
		const { actual, trozo } = this;
		const delante = unosDelante(actual, trozo);
		this.unida = trozo;
		this.paso('mirar', this.sitio(delante), { activo: [this.idBit(trozo), this.idTrozo(), `${actual.id}.c[${delante}]`], comparando: this.bitsDelante() }, this.preguntarCasilla(delante));
	}

	/** Solo se pregunta si contar unos y usar el trozo tal cual llevan a sitios distintos. */
	preguntarCasilla(delante) {
		const cuantas = this.actual.casillas.length;
		if (this.trozo === delante || cuantas === 1) {
			return {};
		}
		const opciones = CASILLA.slice(0, cuantas).map(c => `En la ${c}`);
		return { respuesta: { correcta: delante, opciones } };
	}

	bitsDelante() {
		return [0, 1, 2, 3].slice(0, this.trozo).filter(t => this.actual.mapa[t]).map(t => this.idBit(t));
	}

	idBit(trozo) {
		return `${this.actual.id}.bit[${trozo}]`;
	}

	idTrozo() {
		return `trozo[${this.nivel}]`;
	}

	sitio(delante = 0) {
		return { nodo: this.nombrar(this.actual), trozo: enBits(this.trozo), delante, casilla: CASILLA[delante] };
	}

	nombrar(x) {
		if (esNodo(x)) {
			return { texto: x.camino.length === 0 ? 'la raíz' : `el nodo ${x.camino.map(enBits).join(' ')}`, id: x.id };
		}
		return esCubeta(x) ? { texto: 'la cubeta', id: x.id } : x;
	}

	// ---- Consultas ----------------------------------------------------------------

	nodos(nodo = this.raiz) {
		return [nodo, ...nodo.casillas.filter(esNodo).flatMap(n => this.nodos(n))];
	}

	guardadas() {
		return this.nodos().flatMap(n => n.casillas.filter(x => !esNodo(x)).flatMap(clavesEn));
	}

	valores() {
		return this.guardadas().map(d => d.v);
	}

	/** Las claves a las que no se llega siguiendo su propio hash. */
	fueraDeSuCamino() {
		return this.nodos().flatMap(nodo => nodo.mapa.flatMap((bit, trozo) => {
			const hay = bit ? nodo.casillas[unosDelante(nodo, trozo)] : null;
			if (!hay || esNodo(hay)) {
				return [];
			}
			return clavesEn(hay).filter(d => [...nodo.camino, trozo].some((t, i) => trozosDe(d.v)[i] !== t));
		}));
	}

	describir() {
		const contar = nodo => nodo.casillas.map(x => {
			if (esNodo(x)) {
				return `${this.nombrar(x).texto} (${contar(x)})`;
			}
			return esCubeta(x) ? `cubeta con ${x.claves.map(d => d.v).join(', ')}` : x.v;
		}).join('; ');
		return this.raiz.casillas.length === 0 ? 'Trie de hash vacío.' : `Trie de hash. En la raíz: ${contar(this.raiz)}.`;
	}
}
