import { MapaOrdenado } from './modelo.js';

/** La tabla de índices más grande que admite el dibujo. */
const MAYOR_TABLA = 16;
export const LAPIDA = 'lapida';

/** Entradas que se llegan a usar con cada tamaño: dos tercios de las casillas. */
const capacidadCon = casillas => Math.floor(2 * casillas / 3);

/**
 * Dos arreglos. Las entradas se guardan seguidas, según llegan. La tabla de
 * índices es la que se consulta con la cuenta: cada casilla está vacía (null),
 * tiene una lápida o dice en qué posición de las entradas está la clave.
 */
export class MapaCompacto extends MapaOrdenado {
	crear() {
		this.indices = Array(8).fill(null);
		// Cada una es una entrada o null, el hueco que deja una que se quitó.
		this.guardadas = [];
		this.turno = 1;
		this.limpiar();
	}

	limpiar() {
		this.viaje = null;
		// Posición que se está leyendo al recorrer.
		this.lectura = null;
	}

	get m() {
		return this.indices.length;
	}

	get capacidad() {
		return capacidadCon(this.m);
	}

	get entradas() {
		return this.guardadas.filter(Boolean);
	}

	// ---- Encontrar una clave ----------------------------------------------------------

	/**
	 * Mira casillas de los índices, desde la que dice la cuenta, hasta dar con la
	 * clave o con una vacía. Siempre hay alguna vacía: solo se usan dos tercios.
	 */
	localizar(clave) {
		const natural = clave % this.m;
		this.viaje = { dato: this.dato(clave), natural, i: natural, lapida: null };
		this.contar('calculos');
		this.paso('indices.natural', { clave: this.viaje.dato, m: this.m, i: natural, ultima: this.m - 1 }, { activo: [this.viaje.dato, `t[${natural}]`] }, { respuesta: this.candidatas(clave, this.m) });
		for (;;) {
			const { i } = this.viaje;
			const posicion = this.indices[i];
			this.contar('sondeos');
			if (posicion === null) {
				this.paso('indices.vacia', { clave: this.viaje.dato, i }, { activo: [`t[${i}]`] });
				return null;
			}
			if (posicion !== LAPIDA && this.guardadas[posicion].v === clave) {
				this.contar('comparaciones');
				const entrada = this.guardadas[posicion];
				this.paso('indices.esta', { clave: entrada, i, posicion }, { encontrado: [entrada], activo: [`t[${i}].va`] });
				return { entrada, i, posicion };
			}
			this.contarQueNoSirve(i, posicion);
			this.avanzar();
		}
	}

	contarQueNoSirve(i, posicion) {
		const clave = this.viaje.dato;
		if (posicion === LAPIDA) {
			this.viaje.lapida ??= i;
			this.paso('indices.lapida', { clave, i }, { activo: [`t[${i}]`] });
			return;
		}
		this.contar('comparaciones');
		const otra = this.guardadas[posicion];
		this.paso('indices.otra', { clave, otra, i, posicion }, { comparando: [otra], activo: [`t[${i}].va`] });
	}

	/** A la casilla de al lado; después de la última viene la primera. */
	avanzar() {
		const { viaje } = this;
		viaje.i = (viaje.i + 1) % this.m;
		if (viaje.i === 0) {
			this.paso('indices.vuelta', { ultima: this.m - 1 }, { activo: ['t[0]'] });
		}
	}

	// ---- Poner ------------------------------------------------------------------------

	poner({ clave, valor }) {
		this.limpiar();
		const hallada = this.localizar(clave);
		if (hallada) {
			this.cambiarValor(hallada.entrada, valor);
		}
		else if (this.guardadas.length < this.capacidad || this.rehacer(clave)) {
			this.guardar(clave, valor);
		}
		this.limpiar();
	}

	/** La entrada va siempre detrás de todas; en los índices solo se apunta dónde ha quedado. */
	guardar(clave, valor) {
		const { i, natural, lapida } = this.viaje;
		const posicion = this.guardadas.length;
		const respuesta = this.sitiosCreibles(posicion, natural);
		const entrada = { ...this.nuevaEntrada(clave, valor), desde: this.viaje.dato.id };
		this.guardadas.push(entrada);
		this.contar('movimientos');
		this.paso('entradas.alFinal', { clave: entrada, valor: entrada.valor, posicion }, { nuevo: [entrada] }, { respuesta });
		const donde = lapida ?? i;
		this.indices[donde] = posicion;
		this.contar('movimientos');
		this.paso(lapida === null ? 'indices.apunta' : 'indices.apuntaEnLapida', { clave: entrada, i: donde, posicion }, { activo: [`t[${donde}]`, `t[${donde}].va`] });
	}

	/** ¿En qué entrada se guarda? Tientan el primer hueco y la casilla que ha dado la cuenta. */
	sitiosCreibles(buena, natural) {
		const hueco = this.guardadas.indexOf(null);
		const posibles = [buena, ...(hueco < 0 ? [] : [hueco]), natural, 0, 1, 2].filter(p => p < this.capacidad);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(p => `En la ${p}`) };
	}

	/**
	 * Sin sitio detrás de la última hay que rehacer la tabla. El tamaño nuevo
	 * depende de las que siguen vivas, así que a veces basta con quitar los huecos.
	 * Devuelve false si no cabe ni así.
	 */
	rehacer(clave) {
		const vivas = this.entradas;
		const huecos = this.guardadas.length - vivas.length;
		const casillas = tablaPara(vivas.length);
		if (vivas.length >= capacidadCon(casillas)) {
			this.paso('lleno', { maximo: vivas.length, clave: this.viaje.dato });
			return false;
		}
		this.paso('rehacer.aviso', { clave: this.viaje.dato, vivas: vivas.length, huecos });
		this.viaje = null;
		this.indices = Array(casillas).fill(null);
		this.guardadas = vivas;
		this.contar('copias', vivas.length);
		const caso = vivas.length === 0 ? 'rehacer.desdeCero' : huecos > 0 ? 'rehacer.sinHuecos' : 'rehacer.copia';
		this.paso(caso, { m: casillas, capacidad: this.capacidad, vivas: vivas.length }, { activo: vivas });
		if (vivas.length > 0) {
			this.apuntarTodas(vivas);
		}
		this.recolocar(clave);
		return true;
	}

	apuntarTodas(vivas) {
		vivas.forEach((e, posicion) => { this.indices[this.libreDesde(e.v % this.m)] = posicion; });
		this.contar('calculos', vivas.length);
		this.paso('rehacer.indices', { m: this.m });
	}

	/** La clave que esperaba repite su cuenta con la tabla nueva. Ya se sabe que no está: basta con una casilla libre. */
	recolocar(clave) {
		const natural = clave % this.m;
		const i = this.libreDesde(natural);
		this.viaje = { dato: this.dato(clave), natural, i, lapida: null };
		this.contar('calculos');
		this.paso('rehacer.clave', { clave: this.viaje.dato, m: this.m, natural, i }, { activo: [this.viaje.dato, `t[${i}]`] });
	}

	/** Primera casilla vacía a partir de una. */
	libreDesde(i) {
		while (this.indices[i] !== null) {
			i = (i + 1) % this.m;
		}
		return i;
	}

	// ---- Buscar y quitar ----------------------------------------------------------------

	buscar({ clave }) {
		this.limpiar();
		const hallada = this.localizar(clave);
		if (hallada) {
			const { entrada } = hallada;
			this.paso('buscar.valor', { clave: entrada, valor: entrada.valor, veces: this.cuenta.sondeos }, { encontrado: [entrada, entrada.valor] });
		}
		this.limpiar();
	}

	quitar({ clave }) {
		this.limpiar();
		const hallada = this.localizar(clave);
		if (hallada) {
			const { i, posicion } = hallada;
			this.guardadas[posicion] = null;
			const hayDetras = this.guardadas.slice(posicion + 1).some(Boolean);
			this.paso(hayDetras ? 'entradas.hueco' : 'entradas.huecoFinal', { clave: { texto: clave }, posicion }, { activo: [`e[${posicion}]`] }, hayDetras ? { respuesta: 1 } : {});
			this.indices[i] = LAPIDA;
			this.paso('indices.ponLapida', { clave: { texto: clave }, i }, { activo: [`t[${i}]`] });
		}
		this.limpiar();
	}

	// ---- Recorrer -----------------------------------------------------------------------

	recorrer() {
		this.limpiar();
		if (this.entradas.length === 0) {
			this.paso('vacio');
			return;
		}
		const vistas = [];
		this.guardadas.forEach((e, posicion) => {
			this.lectura = posicion;
			this.contar('visitas');
			if (!e) {
				this.paso('entradas.salta', { posicion }, { visitado: [...vistas], activo: [`e[${posicion}]`] });
				return;
			}
			this.paso('entradas.lee', { posicion, clave: e, valor: e.valor }, { visitado: [...vistas], activo: [e] });
			vistas.push(e);
		});
		this.lectura = null;
		const porIndices = this.indices.filter(Number.isInteger).map(p => this.guardadas[p]);
		this.paso(vistas.length > 1 ? 'recorrer.finCompacto' : 'recorrer.finUna', { claves: vistas, porIndices }, { visitado: vistas });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}
}

/** La menor potencia de dos con al menos tres casillas por entrada viva, entre 8 y lo que cabe en el dibujo. */
function tablaPara(vivas) {
	let casillas = 8;
	while (casillas < 3 * vivas && casillas < MAYOR_TABLA) {
		casillas *= 2;
	}
	return casillas;
}
