import { Modelo } from '../../../nucleo/modelo.js';

/** Palabras distintas que admite el dibujo, entre los dos conjuntos. */
export const MAXIMO = 12;
/** Cartas del mazo que se baraja. Cada palabra es una de ellas. */
export const MAZO = 97;
/** Cuántas barajas se prueban para ver cómo se afina la estimación. */
export const PRUEBAS = [4, 16, 64, 256];

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
const NOMBRES = { a: 'el conjunto A', b: 'el conjunto B', ambos: 'los dos conjuntos' };
const DE_NOMBRES = { a: 'del conjunto A', b: 'del conjunto B', ambos: 'de los dos conjuntos' };
const NO_ESTA_EN = { ...NOMBRES, ambos: 'ninguno de los dos conjuntos' };

const cuentaCon = palabra => [...palabra].reduce((total, letra) => (total * 31 + ALFABETO.indexOf(letra) + 1) % 1009, 0);

/** Números entre 0 y 1 que parecen al azar, pero son siempre los mismos para la misma semilla. */
function azarFijo(semilla) {
	let s = semilla;
	return () => {
		s = (s + 0x6D2B79F5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const guardadas = new Map();

/** El puesto que toca a cada carta en una baraja. Baraja y serie iguales dan siempre lo mismo. */
export function barajar(serie, i) {
	const clave = `${serie}.${i}`;
	if (!guardadas.has(clave)) {
		const azar = azarFijo(serie * 1000 + i + 1);
		const puestos = Array.from({ length: MAZO }, (_, p) => p + 1);
		for (let j = MAZO - 1; j > 0; j--) {
			const otro = Math.floor(azar() * (j + 1));
			[puestos[j], puestos[otro]] = [puestos[otro], puestos[j]];
		}
		guardadas.set(clave, puestos);
	}
	return guardadas.get(clave);
}

const enCien = parte => Math.round(100 * parte);

/** MinHash: la firma de un conjunto es el puesto más bajo de sus palabras en cada baraja. */
export class MinHash extends Modelo {
	crear({ barajas = 6 } = {}) {
		this.k = barajas;
		// Con qué juego de barajas se trabaja. Cambiarlo es volver a barajar todo.
		this.serie = 142;
		// Cada palabra: { id, v, carta, a, b }, con a y b = si está en cada conjunto.
		this.palabras = [];
		this.firmas = { a: [], b: [] };
		// Barajas con los puestos a la vista y barajas ya comparadas.
		this.barajadas = 0;
		this.limpiar();
	}

	/** Lo que solo se ve mientras dura una operación o hasta que empieza otra. */
	limpiar() {
		this.fila = null;
		this.comparadas = 0;
		this.resultado = null;
		this.pruebas = null;
	}

	// ---- Consultas ------------------------------------------------------------

	conjunto(cual) {
		return this.palabras.filter(d => d[cual]);
	}

	get comunes() {
		return this.palabras.filter(d => d.a && d.b).length;
	}

	/** El de verdad: palabras comunes entre palabras distintas. */
	get parecido() {
		return this.palabras.length === 0 ? 0 : this.comunes / this.palabras.length;
	}

	/** Con conjuntos iguales, o sin nada en común, la suerte no influye. */
	get sinError() {
		return this.comunes === 0 || this.comunes === this.palabras.length;
	}

	get firmado() {
		return this.firmas.a.length === this.k && this.firmas.b.length === this.k;
	}

	puesto(dato, i) {
		return barajar(this.serie, i)[dato.carta];
	}

	/** La palabra que sale antes en la baraja i, o null si no hay ninguna. */
	primera(palabras, i) {
		return palabras.reduce((mejor, d) => (mejor === null || this.puesto(d, i) < this.puesto(mejor, i) ? d : mejor), null);
	}

	/** Barajas en las que coinciden las dos firmas, contando solo las k primeras. */
	coincidencias(k) {
		const [a, b] = [this.conjunto('a'), this.conjunto('b')];
		return Array.from({ length: k }, (_, i) => this.primera(a, i) === this.primera(b, i)).filter(Boolean).length;
	}

	/** Lo que suele desviarse la estimación con k barajas, en puntos de cien. */
	desvioTipico(k) {
		return enCien(Math.sqrt(this.parecido * (1 - this.parecido) / k));
	}

	buscarPalabra(v) {
		return this.palabras.find(d => d.v === v);
	}

	// ---- Los conjuntos --------------------------------------------------------

	/** La carta sale de las letras. Si ya es de otra palabra, se toma la siguiente libre. */
	crearPalabra(v) {
		let carta = cuentaCon(v) % MAZO;
		while (this.palabras.some(d => d.carta === carta)) {
			carta = (carta + 1) % MAZO;
		}
		const dato = Object.assign(this.dato(v), { carta, a: false, b: false });
		this.palabras.push(dato);
		return dato;
	}

	borrarFirmas() {
		this.firmas = { a: [], b: [] };
		this.barajadas = 0;
	}

	escribir({ a, b }) {
		this.limpiar();
		const partir = escrito => [...new Set(escrito.split(/[ ,]+/).filter(Boolean))];
		const nuevos = { a: partir(a), b: partir(b) };
		const distintas = new Set([...nuevos.a, ...nuevos.b]).size;
		if (distintas > MAXIMO) {
			this.paso('escribir.muchas', { distintas, maximo: MAXIMO });
			return;
		}
		this.palabras = [];
		this.borrarFirmas();
		for (const cual of ['a', 'b']) {
			nuevos[cual].forEach(v => { (this.buscarPalabra(v) ?? this.crearPalabra(v))[cual] = true; });
		}
		this.paso('escribir', { na: nuevos.a.length, nb: nuevos.b.length, comunes: this.comunes }, { nuevo: this.palabras.slice() });
	}

	anadir({ valor, donde }) {
		this.limpiar();
		const estaba = this.buscarPalabra(valor);
		const entra = (donde === 'ambos' ? ['a', 'b'] : [donde]).filter(cual => !estaba?.[cual]);
		if (entra.length === 0) {
			this.paso('anadir.yaEsta', { palabra: estaba, donde: NOMBRES[donde] }, { encontrado: [estaba] });
			return;
		}
		if (!estaba && this.palabras.length === MAXIMO) {
			this.paso('anadir.lleno', { maximo: MAXIMO });
			return;
		}
		const dato = estaba ?? this.crearPalabra(valor);
		entra.forEach(cual => { dato[cual] = true; });
		const datos = { palabra: dato, donde: NOMBRES[entra.length === 2 ? 'ambos' : entra[0]] };
		this.paso(estaba ? 'anadir.pasa' : 'anadir.entra', datos, { nuevo: [dato] });
		if (this.firmado) {
			this.actualizarAlAnadir(dato, entra);
		}
	}

	/** Al añadir basta comparar con lo apuntado: las demás palabras no se vuelven a mirar. */
	actualizarAlAnadir(dato, entra) {
		const cambian = [];
		for (const cual of entra) {
			for (let i = 0; i < this.k; i++) {
				this.contar('comparaciones');
				const puesto = this.puesto(dato, i);
				if (puesto < this.firmas[cual][i]) {
					this.firmas[cual][i] = puesto;
					cambian.push([cual, i]);
				}
			}
		}
		const datos = { palabra: dato, barajas: barajasDe(cambian), n: barajasDe(cambian).length };
		this.paso(cambian.length > 0 ? 'anadir.baja' : 'anadir.igual', datos, { activo: cambian.map(([cual, i]) => casillaFirma(cual, i)) }, { respuesta: 0 });
	}

	quitar({ valor, donde }) {
		this.limpiar();
		const dato = this.buscarPalabra(valor);
		const sale = (donde === 'ambos' ? ['a', 'b'] : [donde]).filter(cual => dato?.[cual]);
		if (sale.length === 0) {
			this.paso('quitar.noEsta', { palabra: valor, donde: NO_ESTA_EN[donde] });
			return;
		}
		const habiaFirmas = this.firmado;
		sale.forEach(cual => { dato[cual] = false; });
		if (!dato.a && !dato.b) {
			this.palabras = this.palabras.filter(d => d !== dato);
		}
		const palabra = dato.a || dato.b ? dato : { texto: dato.v };
		const datos = { palabra, deDonde: DE_NOMBRES[sale.length === 2 ? 'ambos' : sale[0]] };
		const vacio = ['a', 'b'].find(cual => this.conjunto(cual).length === 0);
		if (!habiaFirmas || vacio) {
			this.borrarFirmas();
			this.paso(habiaFirmas ? 'quitar.vacio' : 'quitar.sale', { ...datos, vacio: NOMBRES[vacio] ?? '' });
			return;
		}
		const eraSuyo = sale.flatMap(cual => this.firmas[cual].flatMap((n, i) => (n === this.puesto(dato, i) ? [[cual, i]] : [])));
		this.paso('quitar.sale', datos, { borrar: eraSuyo.map(([cual, i]) => casillaFirma(cual, i)) });
		this.actualizarAlQuitar(datos.palabra, eraSuyo);
	}

	/** Donde el puesto apuntado era el de la que se va, hay que mirar otra vez todo el conjunto. */
	actualizarAlQuitar(palabra, eraSuyo) {
		for (const [cual, i] of eraSuyo) {
			const quedan = this.conjunto(cual);
			this.contar('comparaciones', quedan.length - 1);
			this.firmas[cual][i] = this.puesto(this.primera(quedan, i), i);
		}
		const barajas = barajasDe(eraSuyo);
		this.paso(eraSuyo.length > 0 ? 'quitar.rehace' : 'quitar.igual', { palabra, barajas, n: barajas.length }, { activo: eraSuyo.map(([cual, i]) => casillaFirma(cual, i)) });
	}

	// ---- Construir las firmas -------------------------------------------------

	/** Un conjunto sin palabras no tiene primera, así que no hay firma. */
	faltanPalabras() {
		const vacios = ['a', 'b'].filter(cual => this.conjunto(cual).length === 0);
		if (vacios.length > 0) {
			this.paso('vacio', { vacios: vacios.map(cual => cual.toUpperCase()), n: vacios.length });
		}
		return vacios.length > 0;
	}

	firmar() {
		this.limpiar();
		if (this.faltanPalabras()) {
			return;
		}
		this.borrarFirmas();
		this.primeraBaraja();
		for (let i = 1; i < this.k; i++) {
			this.siguienteBaraja(i);
		}
		this.fila = null;
		this.paso('firmar.fin', { k: this.k }, { solucion: this.firmas.a.flatMap((_, i) => [casillaFirma('a', i), casillaFirma('b', i)]) });
	}

	repartir(i) {
		this.fila = i;
		this.barajadas = i + 1;
		this.contar('calculos', this.palabras.length);
	}

	apuntar(cual, i) {
		const palabra = this.primera(this.conjunto(cual), i);
		const puesto = this.puesto(palabra, i);
		this.contar('comparaciones', this.conjunto(cual).length - 1);
		this.firmas[cual][i] = puesto;
		return { palabra, puesto };
	}

	/** La primera, despacio: repartir los puestos, el más bajo de A y el más bajo de B. */
	primeraBaraja() {
		this.repartir(0);
		this.paso('firmar.barajar', { mazo: MAZO }, { activo: this.palabras.map(d => casillaPuesto(0, d)) });
		const a = this.apuntar('a', 0);
		this.paso('firmar.a', a, { activo: [casillaPuesto(0, a.palabra), casillaFirma('a', 0)] }, this.preguntarMinimo(a.puesto));
		const b = this.apuntar('b', 0);
		const respuesta = b.puesto === a.puesto ? 0 : b.puesto < a.puesto ? 1 : 2;
		this.paso(respuesta === 0 ? 'firmar.b.igual' : 'firmar.b.distinta', { ...b, otra: a.palabra, otro: a.puesto }, { activo: [casillaPuesto(0, b.palabra), casillaFirma('b', 0)] }, { respuesta });
	}

	preguntarMinimo(correcto) {
		const puestosDe = palabras => palabras.map(d => this.puesto(d, 0)).sort((x, y) => x - y);
		const [suyos, todos] = [puestosDe(this.conjunto('a')), puestosDe(this.palabras)];
		return elegirEntre(correcto, [todos[0], suyos.at(-1), ...suyos, ...todos]);
	}

	siguienteBaraja(i) {
		this.repartir(i);
		const [a, b] = [this.apuntar('a', i), this.apuntar('b', i)];
		const datos = { baraja: i + 1, pa: a.palabra, ma: a.puesto, pb: b.palabra, mb: b.puesto };
		this.paso(a.palabra === b.palabra ? 'firmar.otra.igual' : 'firmar.otra.distinta', datos, { activo: [casillaFirma('a', i), casillaFirma('b', i)] });
	}

	firmarDeGolpe() {
		this.barajadas = this.k;
		this.contar('calculos', this.palabras.length * this.k);
		for (let i = 0; i < this.k; i++) {
			this.apuntar('a', i);
			this.apuntar('b', i);
		}
	}

	// ---- Comparar -------------------------------------------------------------

	comparar() {
		this.limpiar();
		if (this.faltanPalabras()) {
			return;
		}
		if (!this.firmado) {
			this.firmarDeGolpe();
			this.paso('comparar.firmar', { k: this.k });
		}
		for (let i = 0; i < this.k; i++) {
			this.compararBaraja(i);
		}
		this.fila = null;
		const iguales = this.coincidencias(this.k);
		const estimado = enCien(iguales / this.k);
		this.resultado = { iguales, estimado, real: false };
		this.paso('comparar.estima', { iguales, k: this.k, estimado }, {}, elegirEntre(estimado, [100 - estimado, 100, 50, 0], ' %'));
		this.resultado.real = true;
		this.compararConReal(iguales, estimado);
	}

	compararBaraja(i) {
		this.fila = i;
		this.comparadas = i + 1;
		this.contar('comparaciones');
		const [ma, mb] = [this.firmas.a[i], this.firmas.b[i]];
		const palabra = this.primera(this.palabras, i);
		const datos = { baraja: i + 1, ma, mb, palabra, donde: palabra.a ? 'A' : 'B' };
		const casillas = [casillaFirma('a', i), casillaFirma('b', i)];
		if (ma === mb) {
			this.paso('comparar.igual', datos, { encontrado: casillas });
			return;
		}
		this.paso('comparar.distinta', datos, { comparando: casillas });
	}

	compararConReal(iguales, estimado) {
		const real = enCien(this.parecido);
		const datos = { comunes: this.comunes, total: this.palabras.length, real, k: this.k, estimado, desvio: Math.abs(real - estimado), tipico: this.desvioTipico(this.k) };
		const clave = this.comunes === 0 ? 'disjuntos'
			: this.comunes === this.palabras.length ? 'identicos'
				: iguales * this.palabras.length === this.comunes * this.k ? 'exacta' : 'desvia';
		this.paso(`comparar.real.${clave}`, datos);
	}

	rebarajar() {
		this.limpiar();
		const antes = this.firmado ? this.coincidencias(this.k) : null;
		this.serie = 1 + (this.serie + this.azar(998)) % 999;
		if (antes === null) {
			this.paso('rebarajar.sinFirmas');
			return;
		}
		this.firmarDeGolpe();
		this.comparadas = this.k;
		const iguales = this.coincidencias(this.k);
		this.resultado = { iguales, estimado: enCien(iguales / this.k), real: true };
		this.paso(this.sinError ? 'rebarajar.siempre' : 'rebarajar', { antes, iguales, k: this.k, real: enCien(this.parecido) });
	}

	// ---- Más barajas ----------------------------------------------------------

	precision() {
		this.limpiar();
		if (this.faltanPalabras()) {
			return;
		}
		this.pruebas = [];
		const real = enCien(this.parecido);
		this.paso('precision.real', { comunes: this.comunes, total: this.palabras.length, real });
		for (const k of PRUEBAS) {
			const iguales = this.coincidencias(k);
			const estimado = enCien(iguales / k);
			this.contar('calculos', this.palabras.length * k);
			this.pruebas.push({ k, iguales, estimado });
			const desvio = Math.abs(real - estimado);
			const extra = k === PRUEBAS[0] && !this.sinError ? { respuesta: 1 } : {};
			this.paso(desvio === 0 ? 'precision.clava' : 'precision.desvia', { k, iguales, estimado, desvio }, { activo: [`prueba${k}`] }, extra);
		}
		const [pocas, muchas] = [PRUEBAS[0], PRUEBAS.at(-1)];
		this.paso(this.sinError ? 'precision.siempre' : 'precision.fin', { pocas, muchas, conPocas: this.desvioTipico(pocas), conMuchas: this.desvioTipico(muchas) });
	}

	describir() {
		const nombrar = cual => this.conjunto(cual).map(d => d.v).join(', ') || 'vacío';
		const firmas = this.firmado ? ` Firma de A: ${this.firmas.a.join(', ')}. Firma de B: ${this.firmas.b.join(', ')}.` : ' Sin firmas todavía.';
		return `Conjunto A: ${nombrar('a')}. Conjunto B: ${nombrar('b')}.${firmas}`;
	}
}

/** Tres respuestas distintas, de menor a mayor, con la correcta dentro. */
function elegirEntre(correcto, falsas, unidad = '') {
	const tres = [...new Set([correcto, ...falsas])].slice(0, 3).sort((x, y) => x - y);
	return tres.length < 2 ? {} : { respuesta: { correcta: tres.indexOf(correcto), opciones: tres.map(n => `${n}${unidad}`) } };
}

const barajasDe = casillas => [...new Set(casillas.map(([, i]) => i + 1))].sort((x, y) => x - y);

export const casillaFirma = (cual, i) => `f${cual}[${i}]`;
export const casillaPuesto = (i, dato) => `p${i}.${dato.id}`;
