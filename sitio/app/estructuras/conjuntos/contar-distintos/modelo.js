import { Modelo } from '../../../nucleo/modelo.js';

/** Ceros y unos que da la función hash. */
export const BITS = 16;
export const MAX_VALOR = 9999;
/** Valores distintos que se pueden contar aquí. Uno de verdad llega a miles de millones. */
export const MAX_DISTINTOS = 2000;

/**
 * Revuelve un número hasta que sus bits parecen echados a cara o cruz. Es una
 * mezcla de multiplicaciones y desplazamientos: al mismo número, los mismos bits.
 */
export function hashDe(valor) {
	let h = Math.imul(valor + 1, 0x9E3779B1);
	h = Math.imul(h ^ (h >>> 15), 0x85EBCA77);
	h = Math.imul(h ^ (h >>> 13), 0xC2B2AE3D);
	return h >>> (32 - BITS);
}

/** La corrección de la fórmula. Está calculada de antemano para cada número de registros. */
export const CORRECCION = { 8: 0.626, 16: 0.673, 32: 0.697 };

/** «ha llegado 1 valor distinto», «han llegado 5 valores distintos». */
const distintos = n => (n === 1 ? 'ha llegado 1 valor distinto' : `han llegado ${n} valores distintos`);

const suma = numeros => numeros.reduce((s, n) => s + n, 0);
/** Lo que se ha desviado la respuesta, en palabras: «un 8», o «menos de un 1» si es casi nada. */
function porCiento(dice, real) {
	const error = Math.round(100 * Math.abs(dice - real) / real);
	return error === 0 ? 'menos de un 1' : `un ${error}`;
}

export const registro = j => `r[${j}]`;

/**
 * Lo común a las dos variantes. Cada registro recuerda un solo número: lo más
 * lejos que ha aparecido el primer 1. En vistos están los valores de verdad,
 * solo para poder comparar: el contador no los guarda.
 */
class Contador extends Modelo {
	crear({ registros = 1 } = {}) {
		this.registros = Array(registros).fill(0);
		this.vistos = new Set();
		this.llegadas = 0;
		this.recoger();
	}

	/** Quita lo que dejó a la vista la operación anterior. */
	recoger() {
		// El valor que se está tratando: { dato, bits, registro, posicion, repetido, fase }.
		this.lectura = null;
		// La estimación en curso, con todos sus números: { fase, … }.
		this.calculo = null;
		// Los registros de otro contador, mientras se juntan.
		this.otro = null;
	}

	get m() {
		return this.registros.length;
	}

	/** Bits que se gastan en elegir registro. Con uno solo no hace falta ninguno. */
	get prefijo() {
		return Math.log2(this.m);
	}

	/** Lo más que puede guardar un registro: que todos los demás bits sean 0. */
	get tope() {
		return BITS - this.prefijo + 1;
	}

	/** De un valor, qué registro le toca y en qué posición del resto aparece el primer 1. */
	leer(valor) {
		const hash = hashDe(valor);
		const largo = BITS - this.prefijo;
		const resto = hash & (2 ** largo - 1);
		return { registro: hash >>> largo, posicion: resto === 0 ? largo + 1 : Math.clz32(resto) - (32 - largo) + 1 };
	}

	/** Los registros que tendría un contador que solo hubiera visto estos valores. */
	registrosDe(valores) {
		const registros = Array(this.m).fill(0);
		for (const valor of valores) {
			const { registro: j, posicion } = this.leer(valor);
			registros[j] = Math.max(registros[j], posicion);
		}
		return registros;
	}

	// ---- Un valor, paso a paso ----------------------------------------------------

	anadir({ valor }) {
		this.recoger();
		const repetido = this.vistos.has(valor);
		if (!repetido && this.vistos.size === MAX_DISTINTOS) {
			this.paso('lleno', { maximo: MAX_DISTINTOS });
			return;
		}
		this.vistos.add(valor);
		this.llegadas++;
		const dato = this.dato(valor);
		const bits = hashDe(valor).toString(2).padStart(BITS, '0');
		this.lectura = { dato, bits, ...this.leer(valor), repetido, fase: 'hash' };
		this.contar('calculos');
		this.paso('hash', { valor: dato, cuantos: BITS }, { activo: [dato] });
		if (this.m > 1) {
			this.elegirRegistro();
		}
		this.medirRacha();
		this.guardar();
	}

	elegirRegistro() {
		const { dato, bits, registro: j } = this.lectura;
		this.lectura.fase = 'registro';
		const primeros = bits.slice(0, this.prefijo);
		const opciones = tresOpciones(j, [Number.parseInt([...primeros].reverse().join(''), 2), this.m - 1 - j, (j + 1) % this.m, (j + 2) % this.m]);
		this.paso('registro', { valor: dato, primeros, cuantos: this.prefijo, j, ...opciones.datos }, { activo: [registro(j)] }, { respuesta: opciones.respuesta });
	}

	medirRacha() {
		const { bits, posicion } = this.lectura;
		this.lectura.fase = 'racha';
		const resto = bits.slice(this.prefijo);
		if (!resto.includes('1')) {
			this.paso('racha.sinUnos', { cuantos: resto.length, posicion });
			return;
		}
		const unos = [...resto].filter(b => b === '1').length;
		const opciones = tresOpciones(posicion, [posicion - 1, unos, posicion + 1]);
		const clave = posicion === 1 ? 'racha.sinCeros' : 'racha';
		this.paso(this.m === 1 ? `uno.${clave}` : clave, { resto, posicion, ceros: posicion - 1, ...opciones.datos }, {}, { respuesta: opciones.respuesta });
	}

	guardar() {
		const { dato, registro: j, posicion, repetido } = this.lectura;
		const antes = this.registros[j];
		const datos = { valor: dato, j, antes, posicion, suma: antes + posicion };
		this.contar('comparaciones');
		this.lectura.fase = 'guardar';
		if (repetido) {
			this.paso('guardar.repetido', datos, { visitado: [registro(j)] });
			return;
		}
		if (posicion <= antes) {
			this.paso('guardar.igual', datos, { visitado: [registro(j)] }, antes === posicion ? {} : { respuesta: 0 });
			return;
		}
		this.registros[j] = posicion;
		if (antes === 0) {
			this.paso(this.m === 1 ? 'uno.guardar.primero' : 'guardar.primero', datos, { nuevo: [registro(j)] });
			return;
		}
		this.paso('guardar.record', datos, { nuevo: [registro(j)] }, { respuesta: 1 });
	}

	// ---- Muchos valores ------------------------------------------------------------

	/** Valores al azar que todavía no hayan pasado. */
	inventar(cuantos) {
		const nuevos = new Set();
		while (nuevos.size < cuantos) {
			const valor = this.azar(MAX_VALOR + 1);
			if (!this.vistos.has(valor)) {
				nuevos.add(valor);
			}
		}
		return [...nuevos];
	}

	/** Llegan en tandas, cada una tan grande como todas las anteriores juntas. */
	cargar({ cuantos }) {
		this.recoger();
		if (this.vistos.size + cuantos > MAX_DISTINTOS) {
			this.paso('lleno', { maximo: MAX_DISTINTOS });
			return;
		}
		const valores = this.inventar(cuantos);
		this.contar('calculos', cuantos);
		const cortes = cuantos >= 16 ? [8, 4, 2, 1].map(parte => Math.round(cuantos / parte)) : [cuantos];
		let desde = 0;
		for (const hasta of cortes) {
			const antes = this.registros;
			this.pasar(valores.slice(desde, hasta));
			const cambian = this.registros.flatMap((r, j) => (r > antes[j] ? [registro(j)] : []));
			this.paso(this.m === 1 ? 'uno.tanda' : 'cargar.tanda', { hay: this.vistos.size, cambian: cambian.length, m: this.m, record: this.registros[0] }, { nuevo: cambian });
			desde = hasta;
		}
		if (this.m > 1) {
			this.paso('cargar.fin', { cuantos, m: this.m });
		}
		else if (this.vistos.size >= 50) {
			// Con pocos valores las columnas todavía no se parecen a esto.
			this.paso('uno.reparto');
		}
	}

	/** Apunta varios valores de golpe. */
	pasar(valores) {
		const suyos = this.registrosDe(valores);
		this.registros = this.registros.map((r, j) => Math.max(r, suyos[j]));
		valores.forEach(v => this.vistos.add(v));
		this.llegadas += valores.length;
	}

	repetir() {
		this.recoger();
		if (this.vistos.size === 0) {
			this.paso('repetir.vacio');
			return;
		}
		this.pasar([...this.vistos]);
		this.contar('calculos', this.vistos.size);
		this.paso('repetir', { cuantos: this.vistos.size, llegadas: this.llegadas });
	}

	vaciar() {
		this.crear({ registros: this.m });
		this.paso('vaciar');
	}

	describir() {
		const real = `De verdad ${distintos(this.vistos.size)}.`;
		return this.m === 1 ? `Récord guardado: ${this.registros[0]}. ${real}` : `Registros: ${this.registros.join(' ')}. ${real}`;
	}
}

/** El de verdad: muchos registros y una media que no se deja engañar por la suerte. */
export class HyperLogLog extends Contador {
	estimar() {
		this.recoger();
		const { m } = this;
		this.contar('accesos', m);
		if (this.vistos.size === 0) {
			this.paso('estimar.vacio', { m });
			return;
		}
		const c = this.calculo = { ...calcularEstimacion(this.registros), real: this.vistos.size, fase: 'opiniones' };
		const record = Math.max(...this.registros);
		const j = this.registros.indexOf(record);
		this.paso('estimar.opiniones', { j, record, opinion: 2 ** record }, { activo: [registro(j)] });

		c.fase = 'media';
		const cuantos = this.registros.filter(r => r === record).length;
		// Si todos opinan casi lo mismo, las dos medias salen casi iguales.
		const clave = c.media < 1.2 * c.armonica ? 'estimar.media.parecida' : 'estimar.media';
		this.paso(clave, { armonica: conComa(c.armonicaCorta), media: decimal(c.media), mayor: 2 ** record, cuantos });

		c.fase = 'bruta';
		this.paso('estimar.bruta', { m, correccion: conComa(c.correccion), bruta: Math.round(c.bruta) });
		if (c.porVacios) {
			this.contarVacios(c);
		}
		c.fase = 'final';
		const datos = { dice: c.dice, real: c.real, error: porCiento(c.dice, c.real), m, tipico: Math.round(104 / Math.sqrt(m)) };
		this.paso(c.dice === c.real ? 'estimar.clavada' : 'estimar.final', datos);
	}

	contarVacios(c) {
		const vacios = this.registros.flatMap((r, j) => (r === 0 ? [registro(j)] : []));
		c.fase = 'pocos';
		this.paso('estimar.pocos', { limite: 2.5 * this.m, vacios: vacios.length, m: this.m }, { comparando: vacios });
		c.fase = 'vacios';
		this.paso('estimar.vacios', { vacios: vacios.length, m: this.m, dice: c.dice }, { comparando: vacios });
	}

	/** Suma a este contador lo que ha visto otro. Los dos comparten algunos valores. */
	juntar({ propios, comunes }) {
		this.recoger();
		if (this.vistos.size + propios > MAX_DISTINTOS) {
			this.paso('lleno', { maximo: MAX_DISTINTOS });
			return;
		}
		const repetidos = this.sortearVistos(Math.min(comunes, this.vistos.size));
		const suyos = [...this.inventar(propios), ...repetidos];
		this.otro = this.registrosDe(suyos);
		this.paso('juntar.otro', { cuantos: suyos.length, comunes: repetidos.length });

		const cambian = this.otro.flatMap((r, j) => (r > this.registros[j] ? [registro(j)] : []));
		this.pasar(suyos);
		this.contar('comparaciones', this.m);
		this.paso('juntar.maximo', { cambian: cambian.length }, { nuevo: cambian }, { respuesta: 1 });
		this.otro = null;
		this.paso('juntar.fin', { hay: this.vistos.size, comunes: repetidos.length });
	}

	sortearVistos(cuantos) {
		const bolsa = [...this.vistos];
		return Array.from({ length: cuantos }, () => bolsa.splice(this.azar(bolsa.length), 1)[0]);
	}
}

/** La idea de partida: un solo registro para todos los valores. */
export class UnSoloRecord extends Contador {
	/** Cuántos de los valores vistos tienen el primer 1 en cada posición. No lo guarda nadie: es para verlo. */
	get reparto() {
		const cuantos = Array(BITS + 1).fill(0);
		this.vistos.forEach(v => cuantos[this.leer(v).posicion - 1]++);
		if (this.lectura?.fase === 'hash' && !this.lectura.repetido) {
			// Todavía no se ha buscado su primer 1: aún no tiene columna.
			cuantos[this.lectura.posicion - 1]--;
		}
		return cuantos;
	}

	estimar() {
		this.recoger();
		this.contar('accesos');
		const [record] = this.registros;
		if (record === 0) {
			this.paso('estimar.vacio', { m: 1 });
			return;
		}
		const opinion = 2 ** record;
		this.calculo = { opinion, dice: opinion / 2, real: this.vistos.size, fase: 'opinion' };
		this.paso('uno.opinion', { record, opinion }, { activo: [registro(0)] });
		this.calculo.fase = 'mitad';
		this.paso('uno.mitad', { opinion, dice: opinion / 2 });
		this.calculo.fase = 'final';
		const veces = opinion / 2 / this.vistos.size;
		this.paso(veces >= 0.5 && veces <= 2 ? 'uno.cerca' : 'uno.lejos', { dice: opinion / 2, real: this.vistos.size });
	}
}

/** Todos los números de la estimación, desde los registros. */
export function calcularEstimacion(registros) {
	const m = registros.length;
	const opiniones = registros.map(r => 2 ** r);
	const armonica = m / suma(opiniones.map(o => 1 / o));
	const correccion = CORRECCION[m];
	const bruta = correccion * m * armonica;
	const vacios = registros.filter(r => r === 0).length;
	const porVacios = bruta <= 2.5 * m && vacios > 0;
	const dice = Math.round(porVacios ? m * Math.log(m / vacios) : bruta);
	return { opiniones, media: suma(opiniones) / m, armonica, armonicaCorta: recortar(armonica, m * correccion), correccion, bruta, vacios, porVacios, dice };
}

/** La media con los decimales justos para que, al hacer la cuenta con ella, salga lo mismo. */
function recortar(media, factor) {
	const cuadra = n => Math.round(n * factor) === Math.round(media * factor);
	return [1, 2, 3, 4].map(cifras => Number(media.toFixed(cifras))).find(cuadra) ?? media;
}

/** Con un decimal basta para leerlo. */
export const decimal = n => Math.round(n * 10) / 10;

/** La corrección se escribe con todas sus cifras, para que la cuenta cuadre. */
export const conComa = n => String(n).replace('.', ',');

/** La respuesta buena y dos equivocaciones creíbles, de menor a mayor. */
function tresOpciones(correcta, otras) {
	const falsas = [...new Set(otras)].filter(o => o !== correcta && o >= 0).slice(0, 2);
	const todas = [correcta, ...falsas].sort((a, b) => a - b);
	const [a, b, c] = todas;
	return { datos: { a, b, c }, respuesta: { correcta: todas.indexOf(correcta), opciones: ['{a}', '{b}', '{c}'] } };
}
