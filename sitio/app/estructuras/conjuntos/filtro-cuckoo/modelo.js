import { Modelo } from '../../../nucleo/modelo.js';

/** Palabras que admite el dibujo. */
export const MAXIMO = 20;

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';

/** Una cuenta con las letras. Antes de sumar cada una se multiplica, para que el orden cuente. */
const cuentaCon = (palabra, base) => [...palabra].reduce((total, letra) => (total * base + ALFABETO.indexOf(letra) + 1) % 10007, 0);

/** De 1 a 2^bits − 1. El 0 no se usa: en una tabla de verdad marca el sitio libre. */
export const huellaDe = (palabra, bits) => 1 + cuentaCon(palabra, 37) % (2 ** bits - 1);

/**
 * Las cifras binarias que separan las dos cubetas de una huella.
 *
 * Solo depende de la huella, porque al mudarla ya no se tiene la palabra. Y nunca
 * es 0: las dos cubetas serían la misma.
 */
export const cambioDe = (huella, cubetas) => 1 + (huella * 5 + 2) % (cubetas - 1);

/** El XOR lleva de una cubeta a la otra, y también de vuelta. */
export const otraCubeta = (cubeta, huella, cubetas) => cubeta ^ cambioDe(huella, cubetas);

export class FiltroCuckoo extends Modelo {
	crear({ cubetas = 8, ranuras = 2, bits = 6, tope = 6 } = {}) {
		this.cubetas = Array.from({ length: cubetas }, () => Array(ranuras).fill(null));
		this.bits = bits;
		this.tope = tope;
		// Lo añadido de verdad. El filtro no usa esta lista: sirve para saber cuándo acierta.
		this.palabras = [];
		// Veces que se ha quitado algo que nunca se añadió: desde ahí el filtro puede negar lo que sí está.
		this.indebidas = 0;
		this.callado = false;
		this.terminar();
	}

	/** Deja de tratar una palabra. */
	terminar() {
		// La palabra que se está tratando.
		this.palabra = null;
		// Una huella fuera de la tabla: { dato, propia, destinos }.
		this.enAire = null;
		// La última cuenta de «la otra cubeta»: { de, cambio, a }.
		this.cuentaCubeta = null;
	}

	paso(...argumentos) {
		if (!this.callado) {
			super.paso(...argumentos);
		}
	}

	// ---- Consultas sobre el estado --------------------------------------------

	get sitios() {
		return this.cubetas.length * this.cubetas[0].length;
	}

	get guardadas() {
		return this.cubetas.flat().filter(Boolean);
	}

	/** Falsos positivos que cabe esperar de cada 100 consultas: que alguna de las huellas que se miran sea igual. */
	get falsos() {
		const seMiran = 2 * this.guardadas.length / this.cubetas.length;
		const cien = 100 * (1 - (1 - 1 / (2 ** this.bits - 1)) ** seMiran);
		return seMiran === 0 ? 0 : cien < 1 ? 'menos de 1' : Math.round(cien);
	}

	situar(palabra) {
		const huella = huellaDe(palabra, this.bits);
		const primera = cuentaCon(palabra, 31) % this.cubetas.length;
		return { huella, primera, segunda: otraCubeta(primera, huella, this.cubetas.length) };
	}

	/** Las palabras de la lista que el filtro no distingue de esta: misma huella y mismas cubetas. */
	gemelas(palabra) {
		const { huella, primera, segunda } = this.situar(palabra);
		return this.palabras.filter(d => {
			const otra = this.situar(d.v);
			return otra.huella === huella && [primera, segunda].includes(otra.primera);
		});
	}

	/** Las copias guardadas de la huella de una palabra. */
	copias(palabra) {
		const { huella, primera, segunda } = this.situar(palabra);
		return [primera, segunda].flatMap(c => this.cubetas[c].filter(d => d?.v === huella));
	}

	tieneSitio(cubeta) {
		return this.cubetas[cubeta].includes(null);
	}

	// ---- Calcular -------------------------------------------------------------

	calcular(valor) {
		const { huella, primera, segunda } = this.situar(valor);
		this.terminar();
		this.palabra = this.dato(valor);
		this.enAire = { dato: this.dato(huella), propia: true, destinos: [primera] };
		this.contar('calculos', 2);
		this.paso('calcular', { palabra: this.palabra, huella: this.enAire.dato, a: primera }, { activo: [this.enAire.dato] });
		this.enAire.destinos = [primera, segunda];
		this.apuntarCuenta(primera, segunda);
		this.paso('calcular.segunda', { huella: this.enAire.dato, a: primera, b: segunda, cambio: this.cuentaCubeta.cambio }, { activo: [cubeta(segunda)] });
		return { palabra: this.palabra, huella: this.enAire.dato, a: primera, b: segunda };
	}

	apuntarCuenta(de, a) {
		this.contar('calculos');
		this.cuentaCubeta = { de, a, cambio: de ^ a };
	}

	// ---- Añadir ---------------------------------------------------------------

	lleno() {
		if (this.palabras.length < MAXIMO) {
			return false;
		}
		this.terminar();
		this.paso('lleno', { maximo: MAXIMO });
		return true;
	}

	anadir({ valor }) {
		if (this.lleno()) {
			return;
		}
		const datos = this.calcular(valor);
		if (!this.colocar(datos)) {
			return;
		}
		this.palabras.push(datos.palabra);
		this.terminar();
		this.paso('anadir.fin', { palabra: datos.palabra, huella: datos.huella }, { nuevo: [datos.palabra] });
	}

	/** Guarda la huella en una de sus cubetas, echando a otras si hace falta. Devuelve si lo ha conseguido. */
	colocar(datos) {
		const { huella, a, b } = datos;
		// Con las dos cubetas vacías no hay nada que predecir.
		const extra = respuesta => ([a, b].some(c => this.cubetas[c].some(d => d && d !== huella)) ? { respuesta } : {});
		this.contar('accesos');
		if (this.tieneSitio(a)) {
			this.meter(huella, a);
			this.paso('anadir.primera', datos, { nuevo: [huella] }, extra(0));
			return true;
		}
		this.contar('accesos');
		if (this.tieneSitio(b)) {
			this.meter(huella, b);
			this.paso('anadir.segunda', datos, { nuevo: [huella] }, extra(1));
			return true;
		}
		const elegida = [a, b][this.azar(2)];
		this.enAire.destinos = [elegida];
		this.paso('anadir.sinSitio', { ...datos, c: elegida }, { activo: [cubeta(elegida)] }, extra(2));
		return this.mudar(huella, elegida, datos);
	}

	meter(huella, c) {
		this.cubetas[c][this.cubetas[c].indexOf(null)] = huella;
		this.enAire = null;
	}

	/** Cada huella echada va a su otra cubeta y, si tampoco cabe, echa a otra. Hasta el tope. */
	mudar(huella, c, { palabra }) {
		const antes = this.cubetas.map(ranuras => [...ranuras]);
		for (let i = 1; i <= this.tope; i++) {
			huella = this.echar(huella, c, i === 1);
			const destino = otraCubeta(c, huella.v, this.cubetas.length);
			this.enAire.destinos = [destino];
			this.apuntarCuenta(c, destino);
			this.contar('accesos');
			this.paso('mudar.calcular', { huella, c, destino, cambio: this.cuentaCubeta.cambio }, { frontera: [huella], activo: [cubeta(destino)] });
			c = destino;
			if (this.tieneSitio(c)) {
				this.meter(huella, c);
				this.paso('mudar.cabe', { huella, c, n: i }, { nuevo: [huella] }, { respuesta: 0 });
				return true;
			}
		}
		this.paso('mudar.tope', { huella, c, n: this.tope }, { error: [huella] });
		this.cubetas = antes;
		this.terminar();
		this.paso('anadir.noCabe', { palabra: palabra.v });
		return false;
	}

	/** La huella entra y sale otra al azar, que se devuelve. */
	echar(huella, c, esPrimera) {
		const ranura = this.azar(this.cubetas[c].length);
		const victima = this.cubetas[c][ranura];
		this.cubetas[c][ranura] = huella;
		this.enAire = { dato: victima, propia: false, destinos: [] };
		this.cuentaCubeta = null;
		this.contar('expulsiones');
		const datos = { huella, victima, c };
		const marcas = { nuevo: [huella], frontera: [victima] };
		if (victima.v === huella.v) {
			this.paso('echar.igual', datos, marcas);
		}
		else if (esPrimera) {
			this.paso('echar.primera', datos, marcas);
		}
		else {
			this.paso('echar.otra', datos, marcas, { respuesta: 1 });
		}
		return victima;
	}

	/** Muchas palabras seguidas, a un paso por palabra. */
	cargar({ palabras }) {
		for (const valor of palabras.split(/[ ,]+/)) {
			if (this.lleno() || !this.anadirDeUna(valor)) {
				return;
			}
		}
		this.terminar();
		this.paso('cargar.fin', { n: this.guardadas.length, sitios: this.sitios, falsos: this.falsos });
	}

	anadirDeUna(valor) {
		const antes = this.cuenta.expulsiones || 0;
		this.callado = true;
		const datos = this.calcular(valor);
		const cabe = this.colocar(datos);
		this.callado = false;
		this.terminar();
		if (!cabe) {
			this.paso('cargar.noCabe', { palabra: valor, n: this.tope });
			return false;
		}
		this.palabras.push(datos.palabra);
		const n = (this.cuenta.expulsiones || 0) - antes;
		const c = this.cubetas.findIndex(ranuras => ranuras.includes(datos.huella));
		this.paso(n === 0 ? 'cargar.palabra' : 'cargar.echando', { ...datos, c, n }, { nuevo: [datos.palabra, datos.huella] });
		return true;
	}

	// ---- Consultar ------------------------------------------------------------

	consultar({ valor }) {
		const datos = this.calcular(valor);
		for (const c of [datos.a, datos.b]) {
			this.contar('accesos');
			const igual = this.cubetas[c].find(d => d?.v === datos.huella.v);
			if (igual) {
				this.paso('mirar.esta', { ...datos, c }, { activo: [cubeta(c)], encontrado: [igual] }, { respuesta: 2 });
				this.comprobar(datos.palabra, igual);
				return;
			}
			if (c === datos.a) {
				this.paso('mirar.falta', { ...datos, c }, { activo: [cubeta(c)] }, { respuesta: 0 });
			}
		}
		this.negar(datos);
	}

	negar(datos) {
		const marcas = { activo: [cubeta(datos.b)] };
		const anadida = this.palabras.find(d => d.v === datos.palabra.v);
		if (anadida) {
			this.paso('mirar.falsoNegativo', { ...datos, c: datos.b }, { ...marcas, error: [anadida] });
			return;
		}
		// Si ya se quitó algo que no estaba, el «no» deja de ser seguro: entonces no se pregunta.
		this.paso('mirar.noEsta', { ...datos, c: datos.b }, { ...marcas, descartado: [datos.palabra] }, this.indebidas > 0 ? {} : { respuesta: 1 });
	}

	/** Lo que el filtro no puede hacer: mirar la lista para saber si ha acertado. */
	comprobar(palabra, igual) {
		const anadida = this.palabras.find(d => d.v === palabra.v);
		if (anadida) {
			this.paso('consultar.acierto', { palabra: anadida }, { encontrado: [anadida, igual] });
			return;
		}
		const otras = distintas(this.gemelas(palabra.v));
		this.paso('consultar.falso', { palabra, otras, n: otras.length, huella: igual }, { error: [palabra], comparando: [...otras, igual] });
	}

	// ---- Quitar ---------------------------------------------------------------

	quitar({ valor }) {
		const datos = this.calcular(valor);
		const anadida = this.palabras.find(d => d.v === valor);
		const [copia] = this.copias(valor);
		if (!copia) {
			this.contar('accesos', 2);
			this.paso(anadida ? 'quitar.perdida' : 'quitar.noEsta', datos, anadida ? { error: [anadida] } : { descartado: [datos.palabra] });
			return;
		}
		const c = this.cubetas.findIndex(ranuras => ranuras.includes(copia));
		this.contar('accesos', c === datos.a ? 1 : 2);
		if (anadida) {
			this.paso('quitar.encontrada', { ...datos, c }, { borrar: [copia, anadida] });
			this.palabras = this.palabras.filter(d => d !== anadida);
		}
		else {
			this.indebidas++;
			const otras = distintas(this.gemelas(valor));
			this.paso('quitar.indebida', { ...datos, c, otras }, { borrar: [copia], error: [datos.palabra], comparando: otras });
		}
		this.cubetas[c][this.cubetas[c].indexOf(copia)] = null;
		this.acabarDeQuitar(valor, { huella: copia.v, c, bienQuitada: Boolean(anadida) });
	}

	/** Quedan palabras con la misma huella y las mismas cubetas: ¿queda también alguna copia para ellas? */
	acabarDeQuitar(palabra, { huella, c, bienQuitada }) {
		this.terminar();
		const gemelas = this.gemelas(palabra);
		const quedan = this.copias(palabra);
		const datos = { palabra, huella, c };
		if (gemelas.length === 0) {
			this.paso(this.palabras.length === 0 ? 'quitar.ultima' : 'quitar.fin', datos);
		}
		else if (quedan.length === 0) {
			const negadas = distintas(gemelas);
			this.paso('quitar.dano', { ...datos, negadas, n: negadas.length }, { error: gemelas });
		}
		else if (!bienQuitada) {
			this.paso('quitar.descuadrado', { ...datos, n: quedan.length, total: gemelas.length }, { error: gemelas, comparando: quedan });
		}
		else if (gemelas.some(d => d.v === palabra)) {
			this.paso('quitar.repetida', datos, { comparando: [quedan[0], gemelas.find(d => d.v === palabra)] });
		}
		else {
			this.paso('quitar.gemela', { ...datos, otra: gemelas[0] }, { comparando: [quedan[0], gemelas[0]] });
		}
	}

	vaciar() {
		this.cubetas = this.cubetas.map(ranuras => ranuras.map(() => null));
		this.palabras = [];
		this.indebidas = 0;
		this.terminar();
		this.paso('vaciar');
	}

	describir() {
		if (this.guardadas.length === 0) {
			return `Filtro vacío: ${this.cubetas.length} cubetas sin ninguna huella.`;
		}
		const llenas = this.cubetas.flatMap((ranuras, i) => {
			const huellas = ranuras.filter(Boolean).map(d => d.v);
			return huellas.length > 0 ? [`cubeta ${i}: ${huellas.join(', ')}`] : [];
		});
		return `Huellas guardadas, ${llenas.join('; ')}. Palabras añadidas: ${this.palabras.map(d => d.v).join(', ') || 'ninguna'}.`;
	}
}

const distintas = datos => datos.filter((d, i) => datos.findIndex(otro => otro.v === d.v) === i);

export const cubeta = i => `cubeta[${i}]`;
