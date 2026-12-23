import { Modelo } from '../../../nucleo/modelo.js';

/** Con más letras distintas el árbol ya no se lee bien. */
export const MAX_DISTINTAS = 8;
/** Cómo se dibuja el espacio, que cuenta como una letra más. */
export const ESPACIO = '_';

const LADOS = { izq: 'izquierda', der: 'derecha' };
const BIT = { izq: '0', der: '1' };

/** 'mi mamá' → ['M', 'I', '_', 'M', 'A', 'M', 'Á'] */
export const separarLetras = texto => [...texto.toUpperCase()].map(letra => (letra === ' ' ? ESPACIO : letra));

/** Bits por letra cuando a todas se les da un código del mismo largo. */
export const bitsFijos = distintas => Math.max(1, Math.ceil(Math.log2(distintas)));

/** Las hojas de un árbol, de izquierda a derecha. */
export const hojasDe = n => (n.letra ? [n] : [...hojasDe(n.izq), ...hojasDe(n.der)]);

/** Un árbol se nombra por sus letras y su peso: «CD (2)». */
const nombre = n => ({ texto: `${hojasDe(n).map(h => h.letra).join('')} (${n.v})`, id: n.id });

export class Huffman extends Modelo {
	crear({ empates = 'detras' } = {}) {
		this.empates = empates;
		this.empezar([]);
	}

	empezar(letras) {
		this.raiz = null;
		this.ponerMensaje(letras);
		// Una fila por letra distinta, de la que más sale a la que menos.
		this.tabla = [];
		// Los árboles en espera, del que menos pesa al que más.
		this.cola = [];
		// Los que se están uniendo.
		this.fuera = [];
		this.rotulado = false;
	}

	/** La tira de arriba, con letras. Los bits de cada una se ven cuando están escritos. */
	ponerMensaje(letras, { codificando = false } = {}) {
		this.codificando = codificando;
		this.letras = letras.map(letra => ({ ...this.dato(letra), codigo: this.codigoDe(letra), escrito: false }));
		this.bits = null;
		this.salida = [];
	}

	// ---- Construir --------------------------------------------------------------

	construir({ texto }) {
		const letras = separarLetras(texto);
		const distintas = new Set(letras).size;
		if (distintas > MAX_DISTINTAS) {
			this.paso('muchas', { distintas, maximo: MAX_DISTINTAS });
			return;
		}
		this.empezar(letras);
		const fijo = bitsFijos(distintas);
		this.paso(distintas > 1 ? 'inicio' : 'inicio.una', { letra: this.letras[0], distintas, letras: letras.length, fijo, total: fijo * letras.length });
		this.contarLetras();
		this.ponerEnEspera();
		if (distintas === 1) {
			this.acabarConUna();
			return;
		}
		while (this.cola.length > 1) {
			this.unirMenores();
		}
		this.repartirCodigos();
		this.compararConFijo();
	}

	contarLetras() {
		const veces = new Map();
		this.letras.forEach(({ v }) => veces.set(v, (veces.get(v) || 0) + 1));
		// La ordenación respeta los empates: queda antes la que salió antes.
		this.tabla = [...veces].map(([letra, n]) => ({ letra, veces: n, codigo: null, bits: null })).sort((a, b) => b.veces - a.veces);
		const [primera] = this.tabla;
		if (this.tabla.length === 1) {
			this.paso('contar.una', { letra: primera.letra, veces: primera.veces });
			return;
		}
		this.paso(veces.has(ESPACIO) ? 'contar.espacio' : 'contar', { primera: primera.letra });
	}

	ponerEnEspera() {
		const orden = [...new Set(this.letras.map(l => l.v))];
		this.cola = orden.map(letra => ({
			id: this.id(), v: this.filaDe(letra).veces, letra, izq: null, der: null, origen: this.letras.find(l => l.v === letra).id
		})).sort((a, b) => a.v - b.v);
		this.paso(this.cola.length > 1 ? 'hojas' : 'hojas.una');
	}

	/** Los dos que menos pesan se cuelgan de un nodo nuevo, que vuelve a la espera. */
	unirMenores() {
		const { otros, respuesta } = this.preguntarPareja();
		const [a, b] = this.cola.splice(0, 2);
		this.fuera = [a, b];
		this.paso(this.cola.length > 0 ? 'une.saca' : 'une.ultimos', { a: nombre(a), b: nombre(b), ...otros }, { activo: [a, b] }, { respuesta });

		const padre = { id: this.id(), v: a.v + b.v, letra: null, izq: a, der: b };
		this.fuera = [padre];
		this.contar('fusiones');
		this.paso('une.padre', { a: { texto: a.v, id: a.id }, b: { texto: b.v, id: b.id }, padre }, { nuevo: [padre] });

		this.fuera = [];
		if (this.cola.length === 0) {
			this.raiz = padre;
			this.paso('une.raiz', { raiz: padre }, { encontrado: [padre] });
			return;
		}
		this.volverALaEspera(padre);
	}

	volverALaEspera(arbol) {
		const iguales = this.cola.filter(n => n.v === arbol.v);
		const menores = this.cola.filter(n => n.v < arbol.v).length;
		const detras = this.empates === 'detras';
		this.cola.splice(menores + (detras ? iguales.length : 0), 0, arbol);
		if (iguales.length > 0) {
			const igual = detras ? iguales.at(-1) : iguales[0];
			this.paso(detras ? 'vuelve.detras' : 'vuelve.delante.empate', { arbol: nombre(arbol), igual: nombre(igual) }, { activo: [arbol], comparando: [igual] });
			return;
		}
		const siguiente = this.cola[menores + 1];
		this.paso(siguiente ? 'vuelve.delante' : 'vuelve.ultimo', { arbol: nombre(arbol), siguiente: siguiente ? nombre(siguiente) : '' }, { activo: [arbol] });
	}

	/** Solo se pregunta si las otras parejas pesan más: con un empate no habría una sola respuesta. */
	preguntarPareja() {
		const [a, b, ...resto] = this.cola;
		if (resto.length === 0 || resto.at(-1).v === b.v) {
			return {};
		}
		const [penultimo, ultimo] = this.cola.slice(-2);
		const parejas = ['{a} y {ultimo}', '{penultimo} y {ultimo}'];
		const correcta = resto.length % 3;
		parejas.splice(correcta, 0, '{a} y {b}');
		return { otros: { penultimo: nombre(penultimo), ultimo: nombre(ultimo) }, respuesta: { correcta, opciones: parejas } };
	}

	// ---- Los códigos ------------------------------------------------------------

	repartirCodigos() {
		this.rotulado = true;
		this.paso('codigos.regla');
		const largo = fila => this.codigoDe(fila.letra).length;
		// Entre las que salen lo mismo se enseña la de código más corto (o más largo).
		const [frecuente, ...otras] = [...this.tabla].sort((a, b) => b.veces - a.veces || largo(a) - largo(b));
		const rara = otras.sort((a, b) => a.veces - b.veces || largo(b) - largo(a)).shift();
		this.leerCodigo(frecuente, 'codigo.frecuente');
		this.leerCodigo(rara, 'codigo.rara', this.preguntarCodigo(rara));
		if (otras.length > 0) {
			// Se nombran en el mismo orden que en la tabla.
			otras.sort((a, b) => this.tabla.indexOf(a) - this.tabla.indexOf(b));
			otras.forEach(fila => { fila.codigo = this.codigoDe(fila.letra); });
			this.paso(otras.length > 1 ? 'codigo.resto' : 'codigo.otra', { letra: otras[0].letra, codigo: otras[0].codigo, letras: otras.map(f => f.letra) }, { nuevo: otras.map(f => this.casillaDe(f)) });
		}
	}

	leerCodigo(fila, clave, extra) {
		fila.codigo = this.codigoDe(fila.letra);
		const { hoja, enlaces } = this.caminoHasta(fila.letra);
		this.paso(clave, { letra: { texto: fila.letra, id: hoja.id }, codigo: fila.codigo }, { activo: [hoja, ...enlaces], nuevo: [this.casillaDe(fila)] }, extra);
	}

	/** Las respuestas malas son los despistes de siempre: leerlo de abajo arriba o cambiar 0 y 1. */
	preguntarCodigo(fila) {
		const bueno = this.codigoDe(fila.letra);
		const alReves = [...bueno].reverse().join('');
		const cambiado = [...bueno].map(bit => (bit === '0' ? '1' : '0')).join('');
		const malos = [...new Set([alReves, cambiado])].filter(c => c !== bueno);
		const correcta = bueno.length % (malos.length + 1);
		malos.splice(correcta, 0, bueno);
		return { respuesta: { correcta, opciones: malos } };
	}

	compararConFijo() {
		this.tabla.forEach(fila => { fila.bits = fila.veces * fila.codigo.length; });
		const bits = this.tabla.reduce((suma, fila) => suma + fila.bits, 0);
		const fijo = bitsFijos(this.tabla.length);
		const total = fijo * this.letras.length;
		const igual = this.tabla.length === 2 ? 'coste.dos' : 'coste.igual';
		this.paso(bits < total ? 'coste.menos' : igual, { bits, fijo, total }, { nuevo: ['total'] });
	}

	/** Con una sola letra no hay camino que leer: se le da un bit por convenio. */
	acabarConUna() {
		[this.raiz] = this.cola;
		this.cola = [];
		const [fila] = this.tabla;
		this.paso('una.arbol', { letra: { texto: fila.letra, id: this.raiz.id } }, { encontrado: [this.raiz] });
		fila.codigo = this.codigoDe(fila.letra);
		fila.bits = fila.veces;
		this.paso('una.codigo', { letra: fila.letra, bits: fila.bits }, { nuevo: ['total'] });
	}

	// ---- Codificar --------------------------------------------------------------

	codificar({ texto }) {
		if (!this.hayArbol()) {
			return;
		}
		this.ponerMensaje(separarLetras(texto), { codificando: true });
		const falta = this.letras.find(l => l.codigo === null);
		if (falta) {
			this.paso('cod.falta', { letra: falta }, { error: [falta] });
			return;
		}
		this.paso('cod.inicio');
		// Tres letras bastan para ver cómo va; las demás se hacen de una vez.
		const sueltas = this.letras.length > 4 ? this.letras.slice(0, 3) : this.letras;
		sueltas.forEach(letra => this.codificarLetra(letra));
		const resto = this.letras.slice(sueltas.length);
		if (resto.length > 0) {
			resto.forEach(letra => this.escribirBits(letra));
			this.paso('cod.resto', { quedan: resto.length }, { nuevo: resto.map(l => `bits-${l.id}`) });
		}
		this.medirMensaje();
	}

	codificarLetra(letra) {
		this.escribirBits(letra);
		const { hoja, enlaces } = this.caminoHasta(letra.v);
		this.paso(enlaces.length > 0 ? 'cod.letra' : 'cod.letra.una', { letra, codigo: letra.codigo }, { activo: [hoja, ...enlaces], nuevo: [`bits-${letra.id}`] });
	}

	escribirBits(letra) {
		letra.escrito = true;
		this.contar('bits', letra.codigo.length);
	}

	medirMensaje() {
		const bits = this.letras.reduce((suma, l) => suma + l.codigo.length, 0);
		const fijo = bitsFijos(this.tabla.length);
		const total = fijo * this.letras.length;
		this.paso(`cod.${bits < total ? 'menos' : bits > total ? 'mas' : 'igual'}`, { bits, fijo, total });
	}

	// ---- Decodificar ------------------------------------------------------------

	decodificar({ bits }) {
		if (!this.hayArbol()) {
			return;
		}
		this.letras = [];
		this.bits = { valores: [...bits.replace(/\s/g, '')], leidos: 0 };
		this.salida = [];
		this.paso(this.raiz.letra ? 'dec.inicio.una' : 'dec.inicio', {}, { activo: [this.raiz] });
		const acaba = this.raiz.letra ? this.leerConUna() : this.leerBits();
		if (acaba) {
			this.paso('dec.fin', { mensaje: this.salida.map(s => s.v).join('') });
		}
	}

	/** Baja con cada bit y, al llegar a una hoja, vuelve a la raíz. Devuelve si acaba justo. */
	leerBits() {
		let actual = this.raiz;
		let enlaces = [];
		let desde = 0;
		for (const bit of this.bits.valores) {
			const lado = bit === '0' ? 'izq' : 'der';
			const enRaiz = actual === this.raiz;
			enlaces.push(`${actual.id}.${lado}`);
			actual = actual[lado];
			this.leerBit();
			// Desde la raíz no hay duda: siempre se baja.
			this.paso('dec.baja', { bit, lado: LADOS[lado] }, { activo: [actual, ...enlaces, `bit[${this.bits.leidos - 1}]`] }, enRaiz ? {} : { respuesta: lado === 'izq' ? 0 : 1 });
			if (actual.letra) {
				const letra = this.sacarLetra(actual, desde);
				this.paso('dec.letra', { letra: { texto: letra.v, id: letra.id } }, { encontrado: [actual], nuevo: [letra], activo: [this.raiz] }, { respuesta: 2 });
				actual = this.raiz;
				enlaces = [];
				desde = this.bits.leidos;
			}
		}
		if (actual === this.raiz) {
			return true;
		}
		this.paso('dec.medias', { letras: hojasDe(actual).map(h => h.letra) }, { error: [actual], activo: enlaces });
		return false;
	}

	/** En un árbol de una sola hoja cada 0 es la letra, y un 1 no lleva a ningún sitio. */
	leerConUna() {
		const { valores } = this.bits;
		const ceros = valores.includes('1') ? valores.indexOf('1') : valores.length;
		if (ceros > 0) {
			for (let i = 0; i < ceros; i++) {
				this.leerBit();
				this.sacarLetra(this.raiz, i);
			}
			this.paso('dec.una', { letra: this.raiz.letra }, { nuevo: this.salida });
		}
		if (ceros < valores.length) {
			this.paso('dec.noVale', {}, { error: [`bit[${ceros}]`] });
			return false;
		}
		return true;
	}

	leerBit() {
		this.bits.leidos++;
		this.contar('bits');
	}

	/** Escribe la letra encima de los bits que la han dado. */
	sacarLetra(hoja, desde) {
		const letra = { ...this.dato(hoja.letra), de: desde, a: this.bits.leidos - 1, desde: `/${hoja.id}` };
		this.salida.push(letra);
		return letra;
	}

	// ---- Consultas --------------------------------------------------------------

	hayArbol() {
		if (!this.raiz) {
			this.paso('sin.arbol');
		}
		return Boolean(this.raiz);
	}

	filaDe(letra) {
		return this.tabla.find(fila => fila.letra === letra);
	}

	casillaDe(fila) {
		return `tabla[${this.tabla.indexOf(fila)},2]`;
	}

	/** La hoja de una letra y los enlaces por los que se llega, o null si no está. */
	caminoHasta(letra, n = this.raiz) {
		if (!n || n.letra) {
			return n?.letra === letra ? { hoja: n, enlaces: [], codigo: '' } : null;
		}
		for (const lado of ['izq', 'der']) {
			const camino = this.caminoHasta(letra, n[lado]);
			if (camino) {
				return { hoja: camino.hoja, enlaces: [`${n.id}.${lado}`, ...camino.enlaces], codigo: BIT[lado] + camino.codigo };
			}
		}
		return null;
	}

	codigoDe(letra) {
		const camino = this.caminoHasta(letra);
		return camino && (camino.codigo || '0');
	}

	/** Todos los árboles que hay ahora mismo. */
	get arboles() {
		return this.raiz ? [this.raiz] : [...this.fuera, ...this.cola];
	}

	describir() {
		if (this.arboles.length === 0) {
			return this.letras.length ? `Texto: ${this.letras.map(l => l.v).join('')}.` : 'Todavía no hay ningún árbol.';
		}
		if (!this.raiz) {
			return `Árboles, de menos a más peso: ${this.arboles.map(n => nombre(n).texto).join(', ')}.`;
		}
		const codigos = this.tabla.filter(f => f.codigo).map(f => `${f.letra} es ${f.codigo}`);
		return codigos.length ? `Códigos: ${codigos.join(', ')}.${this.describirMensaje()}` : `Un solo árbol, de peso ${this.raiz.v}.`;
	}

	describirMensaje() {
		if (this.bits) {
			return ` Bits leídos: ${this.bits.leidos} de ${this.bits.valores.length}. Mensaje: ${this.salida.map(s => s.v).join('') || 'nada todavía'}.`;
		}
		const escritas = this.letras.filter(l => l.escrito);
		return escritas.length ? ` Escrito: ${escritas.map(l => l.codigo).join(' ')}.` : '';
	}
}
