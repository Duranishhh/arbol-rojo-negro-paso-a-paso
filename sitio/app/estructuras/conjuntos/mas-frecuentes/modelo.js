import { Modelo } from '../../../nucleo/modelo.js';

/** Letras que caben en el dibujo del flujo. */
export const MAXIMO = 24;

const FRACCION = { 2: 'la mitad', 3: 'un tercio', 4: 'un cuarto', 5: 'un quinto' };

/**
 * Lo común a los tres métodos: el flujo, los contadores y la segunda vuelta.
 * Cada método decide qué hacer cuando llega una letra y no queda contador libre.
 *
 * Los métodos solo usan los contadores. El flujo se guarda aparte para poder
 * dibujarlo y para releerlo en la segunda vuelta.
 *
 * Un contador es { letra, fichas }: su cuenta es el número de fichas, y cada
 * ficha es una letra que se ha contado. Las ajenas son cuenta heredada.
 */
export class Flujo extends Modelo {
	crear({ contadores = 1 } = {}) {
		this.flujo = [];
		// Cuántas letras del flujo se han procesado ya. Las demás están esperando.
		this.pasadas = 0;
		this.contadores = Array.from({ length: contadores }, () => ({ letra: null, fichas: [] }));
	}

	// ---- Lo que cada método promete ------------------------------------------------

	/** Se buscan las letras que salen más de una de cada «partes» veces. */
	get partes() {
		return this.contadores.length;
	}

	get fraccion() {
		return FRACCION[this.partes];
	}

	get limite() {
		return this.pasadas / this.partes;
	}

	/** Las veces que hay que salir, como poco, para pasar del límite. */
	get minimoFrecuente() {
		return Math.floor(this.limite) + 1;
	}

	vecesReales(letra) {
		return this.flujo.slice(0, this.pasadas).filter(d => d.v === letra).length;
	}

	pasaDelLimite(letra) {
		return this.vecesReales(letra) * this.partes > this.pasadas;
	}

	// ---- Contadores ----------------------------------------------------------------

	contadorDe(letra) {
		return this.contadores.findIndex(c => c.letra === letra);
	}

	/** Posiciones de los contadores que tienen dueña. */
	get ocupados() {
		return this.contadores.map((c, i) => i).filter(i => this.contadores[i].letra !== null);
	}

	/** La letra de un contador, enlazada con su casilla del dibujo. */
	nombre(i) {
		return { texto: this.contadores[i].letra, id: casillaLetra(i) };
	}

	/** Una copia de la letra va del flujo a su contador. */
	contarEn(i, dato) {
		const ficha = this.copia(dato);
		this.contadores[i].fichas.push(ficha);
		this.pasadas++;
		return ficha;
	}

	// ---- Llegan letras ---------------------------------------------------------------

	llega({ valor }) {
		if (this.flujo.length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		this.flujo.push(this.dato(valor.toUpperCase()));
		this.procesar();
	}

	llegan({ letras }) {
		const todas = letras.toUpperCase().replace(/[ ,]/g, '').split('');
		const caben = todas.slice(0, MAXIMO - this.flujo.length);
		if (caben.length > 0) {
			this.flujo.push(...caben.map(letra => this.dato(letra)));
			this.paso('llegan', { n: caben.length });
			caben.forEach(() => this.procesar());
		}
		if (caben.length < todas.length) {
			this.paso('lleno', { maximo: MAXIMO });
		}
	}

	/** La primera letra que está esperando. */
	procesar() {
		const dato = this.flujo[this.pasadas];
		const suyo = this.contadorDe(dato.v);
		const libre = this.contadorDe(null);
		this.contar('leidas');
		if (suyo >= 0) {
			const ficha = this.contarEn(suyo, dato);
			this.paso(this.clave('suma'), { letra: dato, cuenta: this.contadores[suyo].fichas.length }, { activo: [dato], nuevo: [ficha] }, this.preguntar(0));
		}
		else if (libre >= 0) {
			this.contadores[libre].letra = dato.v;
			const ficha = this.contarEn(libre, dato);
			this.paso(this.clave('entra'), { letra: dato }, { activo: [dato], nuevo: [ficha] }, this.preguntar(1));
		}
		else {
			this.sinSitio(dato);
		}
	}

	clave(que) {
		return `contador.${que}`;
	}

	/** Las opciones son siempre: tiene contador, hay uno libre, no queda ninguno. */
	preguntar(correcta) {
		return { respuesta: { correcta, opciones: this.opciones } };
	}

	// ---- Segunda vuelta ----------------------------------------------------------------

	/** Se relee el flujo contando solo las letras que tienen contador. */
	comprobar() {
		if (this.nadieDestaca()) {
			return;
		}
		const candidatas = this.ocupados.map(i => this.nombre(i));
		const datos = { n: this.pasadas, minimo: this.minimoFrecuente, fraccion: this.fraccion };
		this.contar('leidas', this.pasadas);
		this.paso(this.claves.empieza, { ...datos, candidatas }, { activo: candidatas });
		candidatas.forEach(candidata => this.repasar(candidata, datos));
		this.acabarRepaso(candidatas.filter(c => this.pasaDelLimite(c.texto)), datos);
	}

	/** Sin letras o sin contadores ocupados, la respuesta ya se sabe. */
	nadieDestaca() {
		if (this.pasadas === 0) {
			this.paso('nada');
			return true;
		}
		if (this.ocupados.length === 0) {
			this.paso(this.claves.nadie, { fraccion: this.fraccion, partes: this.partes });
			return true;
		}
		return false;
	}

	repasar(candidata, datos) {
		const pasa = this.pasaDelLimite(candidata.texto);
		const suyas = this.flujo.slice(0, this.pasadas).filter(d => d.v === candidata.texto);
		const [clave, estado] = pasa ? [this.claves.pasa, 'encontrado'] : [this.claves.noPasa, 'error'];
		this.paso(clave, { ...datos, letra: candidata, veces: suyas.length }, { [estado]: [candidata], comparando: suyas });
	}

	get claves() {
		return { nadie: 'nadie', empieza: 'comprobar.empieza', pasa: 'comprobar.si', noPasa: 'comprobar.no' };
	}

	acabarRepaso(frecuentes, datos) {
		if (frecuentes.length > 0) {
			this.paso('comprobar.fin', { ...datos, frecuentes }, { encontrado: frecuentes });
		}
		else {
			this.paso('comprobar.ninguna', datos);
		}
	}

	vaciar() {
		this.crear({ contadores: this.contadores.length });
		this.paso('vaciar');
	}

	describir() {
		const flujo = this.pasadas === 0 ? 'Todavía no ha pasado ninguna letra.' : `Han pasado ${this.pasadas}: ${this.flujo.slice(0, this.pasadas).map(d => d.v).join(' ')}.`;
		return `${flujo} ${this.describirContadores()}`;
	}

	describirContadores() {
		const cuentas = this.ocupados.map(i => `${this.contadores[i].letra}, ${this.contadores[i].fichas.length}`);
		return `Contadores: ${cuentas.join('; ') || 'todos libres'}.`;
	}
}

/** 'A, 3' si se sabe con exactitud; 'A, entre 3 y 5' si no. */
export function margen(letra, minimo, duda) {
	return duda === 0 ? `${letra}, ${minimo}` : `${letra}, entre ${minimo} y ${minimo + duda}`;
}

// ---- Nombres de las piezas del dibujo ------------------------------------------------------

export const casillaLetra = i => `letra[${i}]`;
export const casillaCuenta = i => `cuenta[${i}]`;
