import { Modelo } from '../../../nucleo/modelo.js';

const casillaVacia = () => ({ clave: null, sig: null });

/**
 * Tabla hash con las cadenas dentro del propio arreglo. Cada casilla guarda una
 * clave y el número de la casilla que la sigue en su cadena, o nulo.
 *
 * Con sótano, las últimas casillas quedan fuera de la primera cuenta: ninguna
 * clave tiene ahí su casilla natural, y solo se llega a ellas por un enlace.
 */
export class HashFusionado extends Modelo {
	crear({ casillas = 10, sotano = 0 } = {}) {
		// Las que entran en la cuenta. Las demás son el sótano.
		this.principal = casillas;
		this.estrenar(casillas + sotano);
		// La clave en curso: { dato, papel, natural, calculando, camino }.
		this.viaje = null;
		// Las claves que esperan para entrar.
		this.fuera = [];
	}

	estrenar(total) {
		this.casillas = Array.from({ length: total }, casillaVacia);
		// Desde aquí hacia el principio se busca sitio. Las que quedan después están ocupadas.
		this.libre = total - 1;
	}

	// ---- Consultas ------------------------------------------------------------

	get total() {
		return this.casillas.length;
	}

	get conSotano() {
		return this.total > this.principal;
	}

	get claves() {
		return this.casillas.flatMap(c => (c.clave ? [c.clave] : []));
	}

	naturalDe(clave) {
		return clave % this.principal;
	}

	/** Las casillas de una cadena desde una dada. Se para en una vacía o al dar una vuelta. */
	cadenaDesde(i) {
		const cadena = [];
		while (i !== null && this.casillas[i].clave && !cadena.includes(i)) {
			cadena.push(i);
			i = this.casillas[i].sig;
		}
		return cadena;
	}

	/** Las casillas que hay que mirar para encontrar una clave, o null si no se llega a ella. */
	caminoDe(dato) {
		const cadena = this.cadenaDesde(this.naturalDe(dato.v));
		const k = cadena.findIndex(i => this.casillas[i].clave === dato);
		return k < 0 ? null : cadena.slice(0, k + 1);
	}

	// ---- Seguir una cadena ------------------------------------------------------

	partir(dato, papel) {
		const natural = this.naturalDe(dato.v);
		this.viaje = { dato, papel, natural, calculando: true, camino: [] };
		this.contar('calculos');
		const datos = { clave: dato, m: this.principal, i: natural, ultima: this.principal - 1 };
		this.paso(this.conSotano ? 'calculo.sotano' : 'calculo', datos, { activo: [`t[${natural}]`] }, { respuesta: this.opcionesDeNatural(dato.v) });
		this.viaje.calculando = false;
	}

	opcionesDeNatural(clave) {
		const buena = this.naturalDe(clave);
		const despistes = [this.total - 1, Math.floor(clave / this.principal), buena + 1, buena - 1, buena - 2].filter(i => i >= 0 && i < this.total);
		const elegidas = [...new Set([buena, ...despistes])].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(i => `La ${i}`) };
	}

	/**
	 * Recorre la cadena desde la casilla natural hasta dar con la clave o con el
	 * final. narrar(datos, marcas) cuenta cada casilla en la que no está.
	 */
	seguir(narrar) {
		const { dato, natural, camino } = this.viaje;
		for (let i = natural; ; i = this.casillas[i].sig) {
			camino.push(i);
			this.contar('sondeos');
			const { clave: otra, sig } = this.casillas[i];
			if (otra.v === dato.v) {
				return { esta: true, i };
			}
			narrar({ clave: dato, otra, i, sig, suya: this.naturalDe(otra.v), natural, n: camino.length }, { comparando: [otra] });
			if (sig === null) {
				return { esta: false, i };
			}
		}
	}

	terminar() {
		this.viaje = null;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		this.partir(this.dato(clave), 'busca sitio');
		this.meter();
		this.terminar();
	}

	/** Coloca la clave en curso. Devuelve cómo ha ido: directa, enlazada, fundida, repetida o llena. */
	meter() {
		const { dato, natural } = this.viaje;
		if (this.casillas[natural].clave === null) {
			this.casillas[natural].clave = dato;
			this.contar('sondeos');
			this.paso('insertar.directa', { clave: dato, i: natural }, { nuevo: [dato] });
			return 'directa';
		}
		const deAntes = this.cadenaDesde(natural).map(i => this.casillas[i].clave);
		// Dos cadenas se unen si queda sitio y en esta no hay aún ninguna clave de la casilla.
		const seFunden = this.claves.length < this.total && deAntes.every(otra => this.naturalDe(otra.v) !== natural);
		const { esta, i: ultima } = this.seguir((datos, marcas) => this.contarChoque(datos, marcas, seFunden));
		if (esta) {
			const igual = this.casillas[ultima].clave;
			this.paso('insertar.repetida', { clave: igual, i: ultima }, { encontrado: [igual] });
			return 'repetida';
		}
		if (!this.buscarLibre()) {
			this.paso('libre.ninguna', { clave: dato }, { descartado: [dato] });
			return 'llena';
		}
		this.enlazar(ultima);
		if (seFunden) {
			const suya = this.naturalDe(deAntes[0].v);
			this.viaje.camino = this.cadenaDesde(suya);
			this.paso('fundida', { suya, natural }, { comparando: this.viaje.camino.map(i => this.casillas[i].clave) });
			return 'fundida';
		}
		return 'enlazada';
	}

	/** Lo que se cuenta en cada casilla ocupada. En la primera se ve si quien está es de aquí o de otra cadena. */
	contarChoque(datos, marcas, seFunden) {
		const primera = datos.n === 1;
		const ajena = primera && datos.suya !== datos.natural;
		if (ajena && seFunden) {
			this.paso('fusion', datos, marcas, { respuesta: 1 });
		}
		else if (ajena) {
			this.paso('choque.ajena', datos, marcas);
		}
		const comun = datos.sig === null ? 'cadena.fin' : 'cadena.sigue';
		const choque = datos.sig === null ? 'choque.fin' : 'choque.sigue';
		this.paso(primera && !ajena ? choque : comun, datos, marcas);
	}

	/** Lleva el puntero hacia el principio hasta dar con una casilla vacía. Devuelve false si no queda ninguna. */
	buscarLibre() {
		const { dato, natural } = this.viaje;
		const antes = this.libre;
		const respuesta = this.opcionesDeSitio(natural);
		while (this.libre >= 0 && this.casillas[this.libre].clave) {
			this.libre--;
		}
		const j = this.libre;
		if (j < 0) {
			return false;
		}
		const saleDelSotano = antes >= this.principal && j < this.principal;
		const clave = j >= this.principal ? 'libre.sotano' : saleDelSotano ? 'libre.sale' : 'libre.retrocede';
		this.paso(clave, { clave: dato, natural, j }, { activo: ['puntero:libre', `t[${j}]`] }, { respuesta });
		return true;
	}

	/** Opciones para «¿en qué casilla se guarda?»: la última vacía, la primera y la que sigue a la natural. */
	opcionesDeSitio(natural) {
		const vacias = this.casillas.flatMap((c, i) => (c.clave ? [] : [i]));
		const buena = vacias.at(-1);
		const opciones = [...new Set([buena, vacias.find(i => i > natural), vacias[0]])].filter(i => i !== undefined).sort((a, b) => a - b);
		return opciones.length > 1 ? { correcta: opciones.indexOf(buena), opciones: opciones.map(i => `En la ${i}`) } : undefined;
	}

	/** Guarda la clave en la casilla libre y la engancha detrás de la última de la cadena. */
	enlazar(ultima) {
		const { dato, natural } = this.viaje;
		const j = this.libre;
		this.casillas[j].clave = dato;
		this.paso(j >= this.principal ? 'insertar.guarda.sotano' : 'insertar.guarda', { clave: dato, j }, { nuevo: [dato] });
		this.casillas[ultima].sig = j;
		this.contar('enlaces');
		this.viaje.camino.push(j);
		this.paso('insertar.enlaza', { clave: dato, ultima: this.casillas[ultima].clave, j, natural }, { activo: [`sig[${ultima}]`] });
	}

	// ---- Varias de una vez ------------------------------------------------------

	cargar({ claves }) {
		const datos = claves.map(v => this.dato(v));
		this.fuera = datos;
		this.paso('cargar.inicio', { cuantas: datos.length });
		this.meterEnFila(datos);
		this.paso('cargar.fin', { miradas: this.miradas(), lineal: this.miradasConSondeo(), total: this.total });
	}

	/** Mete las claves que esperan, con un solo paso por cada una. */
	meterEnFila(datos) {
		datos.forEach((dato, k) => {
			const como = this.meterCallando(dato);
			const { camino, natural } = this.viaje;
			const { clave: otra } = this.casillas[natural];
			if (como === 'llena') {
				this.fuera = datos.slice(k);
				this.paso('entra.llena', { clave: dato }, { descartado: [dato] });
				return;
			}
			this.fuera = datos.slice(k + 1);
			const i = camino.at(-1) ?? natural;
			const { clave } = this.casillas[i];
			const ultima = this.casillas[camino.at(-2) ?? i].clave;
			this.paso(`entra.${como}`, { clave, natural, i, ultima, otra, suya: this.naturalDe(otra.v) }, { [como === 'repetida' ? 'encontrado' : 'nuevo']: [clave] });
		});
		this.fuera = [];
		this.terminar();
	}

	/** Lo mismo que insertar, sin contar los pasos. */
	meterCallando(dato) {
		const { grabador } = this;
		this.grabador = null;
		this.partir(dato);
		const como = this.meter();
		this.grabador = grabador;
		return como;
	}

	/** Casillas que se miran en total si se busca cada clave una vez. */
	miradas() {
		return this.claves.reduce((suma, dato) => suma + this.caminoDe(dato).length, 0);
	}

	/** Lo mismo en una tabla igual de grande que probara siempre la casilla siguiente. */
	miradasConSondeo() {
		const ocupadas = Array(this.total).fill(false);
		return this.claves.reduce((suma, { v }) => {
			let intentos = 1;
			while (ocupadas[(v + intentos - 1) % this.total]) {
				intentos++;
			}
			ocupadas[(v + intentos - 1) % this.total] = true;
			return suma + intentos;
		}, 0);
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		const i = this.localizar(clave, 'se busca');
		if (i !== null) {
			this.paso('buscar.si', { clave: this.casillas[i].clave, i, n: this.viaje.camino.length }, { encontrado: [this.casillas[i].clave] });
		}
		this.terminar();
	}

	/** Devuelve la casilla de la clave, o null después de contar que no está. */
	localizar(clave, papel) {
		const dato = this.dato(clave);
		this.partir(dato, papel);
		const { natural } = this.viaje;
		if (this.casillas[natural].clave === null) {
			this.contar('sondeos');
			this.paso('buscar.vacia', { clave: dato, i: natural }, { activo: [`t[${natural}]`] }, { respuesta: 0 });
			return null;
		}
		const { esta, i } = this.seguir((datos, marcas) => {
			if (datos.n === 1 && datos.suya !== natural) {
				this.paso('buscar.ajena', datos, marcas);
			}
			this.paso(datos.sig === null ? 'buscar.no' : 'buscar.sigue', datos, marcas);
		});
		return esta ? i : null;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.localizar(clave, 'se elimina');
		if (i !== null) {
			this.quitar(i, this.viaje.camino.at(-2) ?? null);
		}
		this.terminar();
	}

	/** Saca una clave. Las que van detrás en la cadena salen también y vuelven a entrar. */
	quitar(i, anterior) {
		const casilla = this.casillas[i];
		const clave = { texto: casilla.clave.v };
		this.paso('eliminar.esta', { clave: casilla.clave, i }, { borrar: [casilla.clave] });
		this.viaje = null;
		casilla.clave = null;
		const detras = this.cadenaDesde(casilla.sig);
		if (detras.length > 0) {
			const otra = this.casillas[detras[0]].clave;
			this.paso('eliminar.corta', { clave, i, otra }, { error: [`t[${i}]`], comparando: [otra] }, { respuesta: 1 });
		}
		const salen = detras.map(j => this.casillas[j].clave);
		[i, ...detras].forEach(j => { this.casillas[j] = casillaVacia(); });
		if (anterior !== null) {
			this.casillas[anterior].sig = null;
			this.contar('enlaces');
		}
		this.fuera = salen;
		const previa = anterior === null ? null : this.casillas[anterior].clave;
		const como = salen.length > 0 ? 'eliminar.salen' : previa ? 'eliminar.ultima' : 'eliminar.sola';
		this.paso(como, { clave, i, previa, salen, cuantas: salen.length }, { activo: previa ? [`sig[${anterior}]`] : [`t[${i}]`] });
		this.devolverLibre(Math.max(i, ...detras));
		this.meterEnFila(salen);
	}

	/** Si se vacía una casilla que está después del puntero, tiene que volver hasta ella. */
	devolverLibre(ultima) {
		if (ultima > this.libre) {
			this.libre = ultima;
			this.paso('eliminar.libre', { j: ultima }, { activo: ['puntero:libre'] });
		}
	}

	vaciar() {
		this.estrenar(this.total);
		this.paso('vaciar');
	}

	// ---- El estado en palabras --------------------------------------------------

	describir() {
		const { claves, total, principal } = this;
		const tamano = `Tabla de ${principal} casillas${this.conSotano ? ` y un sótano de ${total - principal}` : ''}`;
		if (claves.length === 0) {
			return `${tamano}, todas vacías.`;
		}
		const ocupadas = this.casillas.flatMap(({ clave, sig }, i) => (clave ? [`${i}: ${clave.v}, ${sig === null ? 'sin siguiente' : `sigue en la ${sig}`}`] : []));
		return `${tamano}. Claves: ${claves.length}. ${ocupadas.join('; ')}.`;
	}
}
