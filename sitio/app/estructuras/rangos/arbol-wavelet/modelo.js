import { Modelo } from '../../../nucleo/modelo.js';

const INICIALES = [5, 2, 7, 1, 4, 8, 2, 6, 3, 5];

const IZQUIERDA = 0;
const DERECHA = 1;

const enPalabras = (desde, hasta) => (desde === hasta ? `la posición ${desde}` : `las posiciones ${desde} a ${hasta}`);
const enLista = valores => valores.map(v => String(v).replace('-', '−')).join(', ');

/** Cuántos bits iguales al que se pide hay entre dos posiciones, sin contar la segunda. */
const cuantos = (n, bit, desde, hasta) => n.bits.slice(desde, hasta).filter(b => b === bit).length;

export const esHoja = n => !n.izq;
/** El mayor de los valores que van a la izquierda. */
export const corteDe = n => n.izq.alfabeto.at(-1);

/**
 * Árbol wavelet. Cada nodo reparte sus valores entre dos hijos: los de la mitad
 * pequeña llevan un 0 y van a la izquierda; los de la grande, un 1 y a la derecha.
 * Los valores de cada nodo se guardan solo para poder verlos: a las preguntas se
 * contesta contando bits.
 */
export class ArbolWavelet extends Modelo {
	crear({ posiciones = 8 } = {}) {
		this.montar(INICIALES.slice(0, posiciones));
		this.completo().forEach(n => { n.visible = n.partido = true; });
	}

	montar(valores) {
		this.raiz = this.partir(valores.map(v => this.dato(v)));
		this.raiz.visible = true;
		this.recoger();
	}

	/** El nodo con estos datos y todo lo que cuelga de él, todavía sin enseñar. */
	partir(datos) {
		const alfabeto = [...new Set(datos.map(d => d.v))].sort((a, b) => a - b);
		const n = { id: this.id(), alfabeto, datos, bits: null, izq: null, der: null, visible: false, partido: false };
		if (alfabeto.length > 1) {
			const corte = alfabeto[Math.ceil(alfabeto.length / 2) - 1];
			n.bits = datos.map(d => (d.v <= corte ? 0 : 1));
			const los = bit => datos.filter((_, i) => n.bits[i] === bit).map(d => this.copia(d));
			n.izq = this.partir(los(0));
			n.der = this.partir(los(1));
		}
		return n;
	}

	/** Quita del dibujo lo que solo hace falta durante una pregunta. */
	recoger() {
		// Por dónde se ha bajado: { nodo, desde, hasta, bit }, del nodo de arriba al actual.
		this.bajada = [];
		// El número que se lleva en la mano: { titulo, dato }.
		this.cuaderno = null;
		// Al leer una posición se tapan los valores: solo se usan los bits.
		this.aCiegas = false;
	}

	completo(n = this.raiz) {
		return n ? [n, ...this.completo(n.izq), ...this.completo(n.der)] : [];
	}

	/** Los nodos que ya existen para el alumno: durante la construcción no están todos. */
	nodos() {
		return this.completo().filter(n => n.visible);
	}

	valores() {
		return this.raiz.datos.map(d => d.v);
	}

	// ---- Construir ----------------------------------------------------------------------

	construir({ valores }) {
		this.montar(valores);
		const { raiz } = this;
		if (esHoja(raiz)) {
			raiz.partido = true;
			this.paso('construir.unico', { valor: raiz.datos[0] }, { nuevo: [raiz] });
			return;
		}
		this.paso('construir.valores', { distintos: raiz.alfabeto }, { nuevo: [raiz] });
		raiz.partido = true;
		this.contar('lecturas', raiz.datos.length);
		this.paso('construir.bits', { pequenos: raiz.izq.alfabeto, corte: corteDe(raiz) }, { nuevo: this.bitsDe(raiz) });
		this.repartir([raiz], 'construir.reparte', this.opcionesDeOrden(raiz));
		let nivel = this.porPartir([raiz]);
		while (nivel.length > 0) {
			nivel.forEach(n => { n.partido = true; });
			this.contar('lecturas', nivel.reduce((s, n) => s + n.datos.length, 0));
			this.paso('construir.nivelBits', { cuantos: nivel.length }, { nuevo: nivel.flatMap(n => this.bitsDe(n)) });
			this.repartir(nivel, 'construir.nivelReparte');
			nivel = this.porPartir(nivel);
		}
		const hojas = this.nodos().filter(esHoja);
		this.paso('construir.fin', { hojas: hojas.length }, { encontrado: hojas });
	}

	bitsDe(n, desde = 0, hasta = n.bits.length - 1, bit = null) {
		return n.bits.map((b, i) => [`${n.id}[${i}]`, b, i]).filter(([, b, i]) => desde <= i && i <= hasta && (bit === null || b === bit)).map(([id]) => id);
	}

	repartir(nivel, clave, extra) {
		const hijos = nivel.flatMap(n => [n.izq, n.der]);
		hijos.forEach(h => {
			h.visible = true;
			h.partido = esHoja(h);
		});
		this.contar('copias', hijos.reduce((s, h) => s + h.datos.length, 0));
		this.paso(clave, {}, { nuevo: hijos }, extra);
	}

	porPartir(nivel) {
		return nivel.flatMap(n => [n.izq, n.der]).filter(h => !esHoja(h));
	}

	/** ¿Bajan ordenados o tal como estaban? Solo se pregunta si hay diferencia. */
	opcionesDeOrden(n) {
		const tal = n.izq.datos.map(d => d.v);
		const [ordenados, comoEstaban] = [enLista([...tal].sort((a, b) => a - b)), enLista(tal)];
		return ordenados === comoEstaban ? {} : { respuesta: { correcta: 1, opciones: [ordenados, comoEstaban] } };
	}

	// ---- Bajar --------------------------------------------------------------------------

	entrar(nodo, desde, hasta) {
		this.bajada.push({ nodo, desde, hasta, bit: null });
		this.contar('visitas');
	}

	actual() {
		return this.bajada.at(-1);
	}

	marcasDeBajada() {
		const tramos = this.bajada.map(t => `${t.nodo.id}.tramo`);
		return { activo: tramos.splice(-1), visitado: tramos };
	}

	/** Los bits del tramo en el nodo actual: cuántos hay y qué lugar ocupan sus piezas. */
	mirarTramo() {
		const { nodo, desde, hasta } = this.actual();
		const ceros = cuantos(nodo, 0, desde, hasta + 1);
		const piezas = bit => this.bitsDe(nodo, desde, hasta, bit);
		return { corte: corteDe(nodo), ceros, unos: hasta - desde + 1 - ceros, piezas };
	}

	/** Pasa al hijo y traduce el tramo a sus posiciones contando los bits de antes y de dentro. */
	bajar(bit) {
		const tramo = this.actual();
		const { nodo, desde, hasta } = tramo;
		const antes = cuantos(nodo, bit, 0, desde);
		const dentro = cuantos(nodo, bit, desde, hasta + 1);
		tramo.bit = bit;
		this.entrar(bit === IZQUIERDA ? nodo.izq : nodo.der, antes, antes + dentro - 1);
		return { antes, dentro };
	}

	bajarContando(bit) {
		const { desde } = this.actual();
		const primera = this.bajada.length === 1;
		const { antes, dentro } = this.bajar(bit);
		const extra = primera ? this.opcionesDePosicion(antes, desde) : {};
		this.paso(bit === IZQUIERDA ? 'bajar.izq' : 'bajar.der', { antes, dentro, desde }, this.marcasDeBajada(), extra);
	}

	/** Los errores típicos: creer que la posición no cambia al bajar, o contar los bits del otro lado. */
	opcionesDePosicion(nueva, vieja) {
		if (nueva === vieja) {
			return {};
		}
		const posibles = [...new Set([nueva, vieja - nueva, vieja])].sort((a, b) => a - b);
		const opciones = posibles.map(p => (p === vieja ? `En la ${p}, como aquí` : `En la ${p}`));
		return { respuesta: { correcta: posibles.indexOf(nueva), opciones } };
	}

	// ---- El que ocupa un lugar al ordenar -------------------------------------------------

	kesimo({ desde, hasta, k }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		const largo = hasta - desde + 1;
		this.entrar(this.raiz, desde, hasta);
		if (k > largo) {
			this.paso('kesimo.pasa', { k, largo }, this.marcasDeBajada());
			this.recoger();
			return;
		}
		this.cuaderno = { titulo: 'buscamos el lugar', dato: this.dato(k) };
		this.paso(esHoja(this.raiz) ? 'kesimo.unico' : 'kesimo.pide', { k, tramo: enPalabras(desde, hasta) }, this.marcasDeBajada());
		while (!esHoja(this.actual().nodo)) {
			this.bajarContando(this.elegirLado());
		}
		const { nodo, desde: primera } = this.actual();
		const elegido = nodo.datos[primera + this.cuaderno.dato.v - 1];
		this.paso('kesimo.hoja', { valor: elegido, k, largo }, { ...this.marcasDeBajada(), encontrado: [elegido] });
		this.recoger();
	}

	/** Los ceros ocupan los primeros lugares; si el buscado cae más allá, está entre los unos. */
	elegirLado() {
		const { corte, ceros, unos, piezas } = this.mirarTramo();
		const k = this.cuaderno.dato.v;
		const bit = k <= ceros ? IZQUIERDA : DERECHA;
		if (bit === DERECHA) {
			this.cuaderno.dato = { id: this.cuaderno.dato.id, v: k - ceros };
		}
		const clave = bit === IZQUIERDA ? 'kesimo.izq' : ceros > 0 ? 'kesimo.der' : 'kesimo.sinCeros';
		const marcas = { ...this.marcasDeBajada(), frontera: piezas(bit), descartado: piezas(1 - bit) };
		this.paso(clave, { k, corte, ceros, unos, queda: k - ceros }, marcas, { respuesta: bit });
		return bit;
	}

	// ---- Contar los menores ----------------------------------------------------------------

	menores({ desde, hasta, valor }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		this.entrar(this.raiz, desde, hasta);
		this.cuaderno = { titulo: 'menores contados', dato: this.dato(0) };
		this.paso('menores.pide', { valor, tramo: enPalabras(desde, hasta) }, this.marcasDeBajada());
		while (!esHoja(this.actual().nodo)) {
			const bit = this.apartarSeguros(valor);
			if (this.mirarTramo().piezas(bit).length === 0) {
				this.paso('menores.vacio', { valor, total: this.cuaderno.dato.v }, { ...this.marcasDeBajada(), encontrado: [this.cuaderno.dato] });
				this.recoger();
				return;
			}
			this.bajarContando(bit);
		}
		this.contarHoja(valor);
		this.recoger();
	}

	sumarMenores(n) {
		this.cuaderno.dato = { id: this.cuaderno.dato.id, v: this.cuaderno.dato.v + n };
	}

	/** Un lado se decide entero, para contarlo o para descartarlo. Devuelve el otro. */
	apartarSeguros(valor) {
		const { corte, ceros, unos, piezas } = this.mirarTramo();
		this.contar('comparaciones');
		if (valor <= corte) {
			this.paso(ceros > 0 ? 'menores.izq' : 'menores.soloUnos', { valor, corte, unos }, { ...this.marcasDeBajada(), frontera: piezas(0), descartado: piezas(1) }, ceros > 0 ? { respuesta: 1 } : {});
			return IZQUIERDA;
		}
		this.sumarMenores(ceros);
		const clave = ceros === 0 ? 'menores.sinCeros' : unos === 0 ? 'menores.soloCeros' : 'menores.der';
		this.paso(clave, { valor, corte, ceros }, { ...this.marcasDeBajada(), encontrado: piezas(0), frontera: piezas(1) }, ceros > 0 ? { respuesta: 0 } : {});
		return DERECHA;
	}

	contarHoja(valor) {
		const { nodo, desde, hasta } = this.actual();
		const quedan = nodo.datos.slice(desde, hasta + 1);
		const cuentan = quedan[0].v < valor;
		this.contar('comparaciones');
		if (cuentan) {
			this.sumarMenores(quedan.length);
		}
		this.paso(cuentan ? 'menores.hojaSi' : 'menores.hojaNo', { valor, este: quedan[0], quedan: quedan.length, total: this.cuaderno.dato.v }, { ...this.marcasDeBajada(), encontrado: [this.cuaderno.dato] });
	}

	// ---- Leer una posición -------------------------------------------------------------------

	leer({ posicion }) {
		this.aCiegas = true;
		this.entrar(this.raiz, posicion, posicion);
		this.paso(esHoja(this.raiz) ? 'leer.unico' : 'leer.pide', { posicion }, this.marcasDeBajada());
		while (!esHoja(this.actual().nodo)) {
			const { nodo, desde } = this.actual();
			const bit = nodo.bits[desde];
			const { antes } = this.bajar(bit);
			this.paso(bit === IZQUIERDA ? 'leer.izq' : 'leer.der', { posicion: desde, corte: corteDe(nodo), antes }, this.marcasDeBajada(), this.opcionesDePosicion(antes, desde));
		}
		const { nodo, desde } = this.actual();
		this.paso('leer.hoja', { posicion, valor: nodo.datos[desde] }, { ...this.marcasDeBajada(), encontrado: [nodo.datos[desde]] });
		this.recoger();
	}

	describir() {
		const bits = this.nodos().filter(n => n.partido && !esHoja(n)).map(n => `${enLista(n.alfabeto)}: ${n.bits.join('')}`);
		return `Valores: ${this.aCiegas ? 'tapados' : enLista(this.valores())}. ${bits.length > 0 ? `Bits de cada nodo, por los valores que reparte. ${bits.join('; ')}.` : 'Un solo nodo, sin nada que repartir.'}`;
	}
}
