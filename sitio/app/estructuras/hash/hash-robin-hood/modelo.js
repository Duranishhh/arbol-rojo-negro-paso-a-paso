import { Modelo } from '../../../nucleo/modelo.js';

/**
 * Tabla hash con sondeo lineal en la que cada clave lleva apuntados los pasos que
 * la separan de su casilla natural, su casa: { id, v, pasos }.
 *
 * Al insertar, quien está más lejos de casa se queda la casilla. De ahí salen la
 * parada temprana al buscar y el borrado sin marcas.
 */
export class HashRobinHood extends Modelo {
	crear({ casillas = 8 } = {}) {
		this.casillas = Array(casillas).fill(null);
		// La clave en curso y la casilla que mira: { dato, papel, i, fase }.
		this.viaje = null;
		// La casilla que se ha quedado vacía al eliminar.
		this.hueco = null;
		// Las que esperan para entrar. Al colocar una, su puesto se queda vacío.
		this.pendientes = [];
		// Las mismas claves con sondeo lineal, solo mientras se comparan.
		this.lineal = null;
	}

	get m() {
		return this.casillas.length;
	}

	get claves() {
		return this.casillas.filter(Boolean);
	}

	casaDe(dato) {
		return dato.v % this.m;
	}

	/** Pasos que hay desde la casa de una clave hasta la casilla i, siempre hacia delante. */
	pasosHasta(dato, i) {
		return (i - this.casaDe(dato) + this.m) % this.m;
	}

	siguiente(i) {
		return (i + 1) % this.m;
	}

	nuevaClave(v) {
		return { ...this.dato(v), pasos: 0 };
	}

	// ---- Recorrer la tabla ----------------------------------------------------

	/** Pone la clave en su casa y cuenta de dónde sale. */
	partir(dato, papel) {
		const casa = this.casaDe(dato);
		this.viaje = { dato, papel, i: casa, fase: 'natural' };
		this.contar('calculos');
		this.paso('natural', { clave: dato, m: this.m, i: casa, ultima: this.m - 1 }, { activo: ['resto', `t[${casa}]`] });
		this.viaje.fase = 'sondeo';
		this.contar('sondeos');
	}

	/** Un paso más: la casilla siguiente, y uno más lejos de casa. */
	avanzar() {
		const { viaje } = this;
		viaje.i = this.siguiente(viaje.i);
		viaje.dato.pasos++;
		this.contar('sondeos');
		if (viaje.i === 0) {
			this.paso('vuelta', { ...this.situacion(), ultima: this.m - 1 }, { activo: ['t[0]'] });
		}
	}

	/** Lo que hay que saber para decidir: quién llega, quién está y a cuántos pasos cada una. */
	situacion() {
		const { dato: clave, i } = this.viaje;
		const otra = this.casillas[i];
		return { clave, i, d: clave.pasos, otra, suya: otra?.pasos };
	}

	/**
	 * Avanza hasta la clave, una casilla vacía o una clave que esté más cerca de su
	 * casa. Más allá de cualquiera de las tres, la clave no puede estar.
	 */
	recorrer() {
		for (;;) {
			const { clave, otra, d, suya } = this.situacion();
			if (!otra) {
				return 'vacia';
			}
			if (otra.v === clave.v) {
				return 'igual';
			}
			if (suya < d) {
				return 'cercana';
			}
			if (d === this.m - 1) {
				return 'agotado';
			}
			this.contarQueSigue();
			this.avanzar();
		}
	}

	contarQueSigue() {
		const datos = this.situacion();
		const { clave, otra, d, suya } = datos;
		const texto = this.viaje.papel !== 'busca sitio' ? 'buscar.sigue' : suya === d ? 'insertar.empate' : 'insertar.masLejos';
		// A 0 pasos no se le puede quitar el sitio a nadie: no hay nada que decidir.
		this.paso(texto, datos, { comparando: [otra, clave] }, d > 0 ? { respuesta: 0 } : {});
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		this.meter(this.nuevaClave(clave));
		this.viaje = null;
	}

	/** Mete una clave y dice cómo ha ido: { como, movidas }. */
	meter(dato) {
		const llena = this.claves.length === this.m;
		this.partir(dato, 'busca sitio');
		const fin = this.recorrer();
		if (fin === 'igual') {
			const { otra, i } = this.situacion();
			this.paso('insertar.repetida', { clave: otra, i }, { encontrado: [otra] });
			return { como: 'repetida', movidas: [] };
		}
		if (llena) {
			this.paso('insertar.llena', { clave: dato, m: this.m }, { descartado: [dato] });
			return { como: 'fuera', movidas: [] };
		}
		const movidas = this.acomodar();
		return { como: movidas.length > 0 ? 'quita' : dato.pasos === 0 ? 'directa' : 'entra', movidas };
	}

	/** Cada clave se queda donde le toca y la que pierde el sitio sigue buscando. Devuelve las que se han movido. */
	acomodar() {
		const movidas = [];
		for (;;) {
			const { otra, d, suya } = this.situacion();
			if (!otra) {
				this.ocuparVacia(movidas.length > 0);
				return movidas;
			}
			if (suya < d) {
				this.quitarSitio();
				movidas.push(otra);
			}
			else {
				this.contarQueSigue();
			}
			this.avanzar();
		}
	}

	quitarSitio() {
		const datos = this.situacion();
		const { clave, otra, i } = datos;
		this.paso('insertar.gana', datos, { comparando: [otra, clave] }, { respuesta: 1 });
		this.casillas[i] = clave;
		this.viaje.dato = otra;
		this.contar('intercambios');
		this.paso('insertar.cambio', datos, { nuevo: [clave], activo: [otra] });
	}

	ocuparVacia(desplazada) {
		const { clave, i, d } = this.situacion();
		this.casillas[i] = clave;
		this.viaje.fase = 'fin';
		const texto = desplazada ? 'insertar.recolocada' : d === 0 ? 'insertar.directa' : 'insertar.libre';
		this.paso(texto, { clave, i, d }, { nuevo: [clave] });
	}

	// ---- Insertar varias ------------------------------------------------------

	cargar({ claves }) {
		const datos = claves.map(v => this.nuevaClave(v));
		this.pendientes = [...datos];
		this.paso('cargar.inicio', { cuantas: datos.length });
		datos.forEach((dato, k) => {
			this.pendientes[k] = null;
			const { como, movidas } = this.enSilencio(() => this.meter(dato));
			this.viaje = null;
			this.contarEntrada(dato, como, movidas);
		});
		this.pendientes = [];
		this.paso('cargar.fin', { guardadas: this.claves.length, m: this.m, ...this.reparto(this.casillas) });
	}

	contarEntrada(dato, como, movidas) {
		const clave = this.claves.find(c => c.v === dato.v) || { texto: dato.v };
		const estado = como === 'repetida' ? 'encontrado' : 'nuevo';
		const marcas = como === 'fuera' ? {} : { [estado]: [clave], activo: movidas };
		this.paso(`cargar.${como}`, { clave, i: this.casillas.indexOf(clave), d: dato.pasos, movidas, cuantas: movidas.length }, marcas);
	}

	/** Hace algo sin contar sus pasos. */
	enSilencio(hacer) {
		const { grabador } = this;
		this.grabador = null;
		try {
			return hacer();
		}
		finally {
			this.grabador = grabador;
		}
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ clave }) {
		if (this.localizar(clave, 'se busca')) {
			const { otra, i, d } = this.situacion();
			this.paso('buscar.si', { clave: otra, i, n: d + 1 }, { encontrado: [otra] });
		}
		this.viaje = null;
	}

	/** Lleva el viaje hasta la clave. Si no está, lo cuenta y devuelve false. */
	localizar(clave, papel) {
		this.partir(this.nuevaClave(clave), papel);
		const fin = this.recorrer();
		if (fin === 'igual') {
			return true;
		}
		const datos = this.situacion();
		if (fin === 'cercana') {
			this.paso('buscar.parar', datos, { comparando: [datos.otra, datos.clave] }, { respuesta: 1 });
		}
		else {
			this.paso(`buscar.${fin}`, { ...datos, m: this.m }, fin === 'vacia' ? { activo: [`t[${datos.i}]`] } : { comparando: [datos.otra, datos.clave] });
		}
		return false;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ clave }) {
		const esta = this.localizar(clave, 'se elimina');
		const { i, otra } = this.situacion();
		if (esta) {
			this.paso('eliminar.esta', { clave: otra, i }, { borrar: [otra] });
		}
		this.viaje = null;
		if (esta) {
			this.casillas[i] = null;
			this.hueco = i;
			this.paso('eliminar.hueco', { clave: { texto: clave }, i }, { activo: [`t[${i}]`] });
			this.cerrarHueco();
			this.hueco = null;
		}
	}

	/** Las que siguen retroceden una casilla, hasta una vacía o una que ya esté en su casa. */
	cerrarHueco() {
		for (;;) {
			const { hueco } = this;
			const j = this.siguiente(hueco);
			const otra = this.casillas[j];
			if (!otra) {
				this.paso('atras.vacia', { j, hueco }, { activo: [`t[${j}]`] });
				return;
			}
			const suya = otra.pasos;
			if (suya === 0) {
				this.paso('atras.casa', { otra, suya, j, hueco }, { comparando: [otra] }, { respuesta: 1 });
				return;
			}
			this.casillas[hueco] = otra;
			this.casillas[j] = null;
			otra.pasos--;
			this.hueco = j;
			this.contar('movimientos');
			this.paso('atras.mueve', { otra, suya, ahora: otra.pasos, j, hueco }, { activo: [otra] }, { respuesta: 0 });
		}
	}

	// ---- Comparar con el sondeo lineal ----------------------------------------

	comparar() {
		if (this.claves.length === 0) {
			this.paso('comparar.nada');
			return;
		}
		this.lineal = this.conSondeoLineal();
		this.paso('comparar.lineal', { cuantas: this.claves.length });
		const aqui = this.reparto(this.casillas);
		const alli = this.reparto(this.lineal);
		this.paso('comparar.suma', { total: aqui.total });
		const lejos = [...this.claves.filter(c => c.pasos === aqui.maximo), ...this.lineal.filter(c => c?.pasos === alli.maximo)];
		this.paso(aqui.maximo < alli.maximo ? 'comparar.mejor' : 'comparar.igual', { maximo: aqui.maximo, otro: alli.maximo }, aqui.maximo < alli.maximo ? { comparando: lejos } : {});
		this.lineal = null;
	}

	/** Las mismas claves en otra tabla, donde quien llega primero no se mueve. */
	conSondeoLineal() {
		const tabla = Array(this.m).fill(null);
		// Los identificadores crecen, así que ordenan las claves por su llegada.
		const llegada = dato => Number(dato.id.slice(1));
		for (const dato of this.claves.sort((a, b) => llegada(a) - llegada(b))) {
			let i = this.casaDe(dato);
			while (tabla[i]) {
				i = this.siguiente(i);
			}
			tabla[i] = { ...this.dato(dato.v), pasos: this.pasosHasta(dato, i), desde: `/${dato.id}` };
		}
		return tabla;
	}

	/** Suma de los pasos de todas las claves y los de la que está más lejos. */
	reparto(tabla) {
		const pasos = tabla.filter(Boolean).map(c => c.pasos);
		return { total: pasos.reduce((s, p) => s + p, 0), maximo: Math.max(0, ...pasos) };
	}

	vaciar() {
		this.casillas = Array(this.m).fill(null);
		this.paso('vaciar');
	}

	describir() {
		const { claves, m } = this;
		if (claves.length === 0) {
			return `Tabla de ${m} casillas, todas vacías.`;
		}
		const ocupadas = this.casillas.flatMap((c, i) => (c ? [`casilla ${i}, ${c.v}, a ${c.pasos} ${c.pasos === 1 ? 'paso' : 'pasos'} de su casa`] : []));
		return `Tabla de ${m} casillas. Claves guardadas: ${claves.length} (${ocupadas.join('; ')}).`;
	}
}
