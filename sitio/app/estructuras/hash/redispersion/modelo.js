import { Modelo } from '../../../nucleo/modelo.js';

/** La tabla nunca baja de aquí. */
export const MINIMO = 4;
/** Ni sube de aquí: es lo que admite el dibujo. */
export const MAXIMO = 16;
/** Claves que admite el dibujo en una sola cubeta. */
const MAX_CADENA = 5;
/** Operaciones que recuerda la gráfica. */
export const RECUERDA = 12;
/** Se encoge por debajo de la cuarta parte del umbral. */
const MARGEN = 4;

/**
 * Tabla hash con cadenas que cambia de tamaño según lo llena que esté.
 *
 * Aquí está lo común. Cada variante decide qué se hace al abrir una tabla nueva
 * (prepararReparto y repartir) y si las demás operaciones adelantan trabajo pendiente (adelantar).
 */
export class TablaQueSeMuda extends Modelo {
	crear({ umbral = 75 } = {}) {
		this.umbral = umbral / 100;
		this.tabla = this.nuevaTabla(MINIMO);
		// Solo mientras dura una mudanza: la tabla que se abandona y la cubeta que toca vaciar.
		this.vieja = null;
		this.siguiente = null;
		this.tamano = 0;
		// La cuenta de la operación en curso: qué clave, en qué tabla y qué cubeta le toca.
		this.calculo = null;
		// Claves mudadas en cada una de las últimas operaciones.
		this.historial = [];
	}

	nuevaTabla(m) {
		return { id: this.id('t'), cubetas: Array.from({ length: m }, () => []), alto: 0 };
	}

	// ---- Operaciones ------------------------------------------------------------

	insertar({ clave }) {
		this.empezar();
		this.adelantar();
		const entra = this.anadir(clave);
		this.revisarCarga(entra ? 'insertar' : null);
		this.calculo = null;
	}

	buscar({ clave }) {
		this.empezar();
		this.adelantar();
		const { tabla, i, dato } = this.localizar(clave);
		if (dato) {
			this.paso(tabla === this.vieja ? 'buscar.siVieja' : 'buscar.si', { clave: dato, i, veces: this.cuenta.comparaciones }, { encontrado: [dato] });
		}
		else {
			this.contarAusente(clave, i);
		}
		this.revisarCarga();
		this.calculo = null;
	}

	eliminar({ clave }) {
		this.empezar();
		this.adelantar();
		const { tabla, i, dato } = this.localizar(clave);
		if (dato) {
			this.quitar(tabla.cubetas[i], dato, i);
		}
		else {
			this.contarAusente(clave, i);
		}
		this.revisarCarga(dato ? 'eliminar' : null);
		this.calculo = null;
	}

	vaciar() {
		this.crear(this.parametros);
		this.paso('vaciar', { m: MINIMO });
	}

	/** Añade muchas de una vez, con un solo paso por clave. */
	cargar({ claves }) {
		const mudadas = [];
		for (const clave of claves) {
			const antes = this.tabla.cubetas.length;
			const habia = this.tamano;
			const repetida = this.claves().includes(clave);
			this.enSilencio(() => this.insertar({ clave }));
			const k = this.historial.at(-1).v;
			mudadas.push(k);
			const dato = this.buscarDato(clave) || { texto: clave };
			const como = repetida ? 'repetida' : this.tamano === habia ? 'fuera' : this.tabla.cubetas.length > antes ? this.textoCargaCrece : k > 0 ? 'mudando' : 'entra';
			this.paso(`cargar.${como}`, { clave: dato, m: this.tabla.cubetas.length, k }, dato.id ? { [repetida ? 'encontrado' : 'nuevo']: [dato] } : {});
		}
		const total = mudadas.reduce((a, b) => a + b, 0);
		this.paso('cargar.fin', { pico: Math.max(...mudadas), media: total / claves.length });
	}

	enSilencio(hacer) {
		const { grabador } = this;
		this.grabador = null;
		try {
			hacer();
		}
		finally {
			this.grabador = grabador;
		}
	}

	empezar() {
		this.historial = [...this.historial, { id: this.id('h'), v: 0 }].slice(-RECUERDA);
	}

	// ---- Encontrar el sitio de una clave ------------------------------------------

	calcular(clave, tabla, texto) {
		const m = tabla.cubetas.length;
		const i = clave % m;
		this.calculo = { clave, tabla: tabla.id, i };
		this.contar('calculos');
		if (texto) {
			this.paso(texto, { clave, m, i }, { activo: ['cuenta', `${tabla.id}[${i}]`] });
		}
		return i;
	}

	/** Busca la clave en la tabla y, si hay una mudanza a medias, antes en la vieja. */
	localizar(clave) {
		if (this.vieja) {
			const i = this.calcular(clave, this.vieja, 'calculo.vieja');
			const dato = this.mirar(this.vieja, i, clave);
			if (dato) {
				return { tabla: this.vieja, i, dato };
			}
			this.paso('mirar.vieja', { clave, i }, { descartado: [`${this.vieja.id}[${i}]`, ...this.vieja.cubetas[i]] }, { respuesta: 1 });
		}
		const i = this.calcular(clave, this.tabla, this.vieja ? 'calculo.nueva' : 'calculo');
		return { tabla: this.tabla, i, dato: this.mirar(this.tabla, i, clave) };
	}

	mirar(tabla, i, clave) {
		const cubeta = tabla.cubetas[i];
		const k = cubeta.findIndex(d => d.v === clave);
		this.contar('comparaciones', k < 0 ? cubeta.length : k + 1);
		return k < 0 ? null : cubeta[k];
	}

	contarAusente(clave, i) {
		const marcas = { descartado: [`${this.tabla.id}[${i}]`, ...this.tabla.cubetas[i]] };
		this.paso(this.vieja ? 'buscar.noDoble' : 'buscar.no', { clave, i }, marcas);
	}

	// ---- Añadir y quitar ----------------------------------------------------------

	/** Las claves nuevas entran siempre en la tabla nueva. Devuelve si ha entrado. */
	anadir(clave) {
		const { i, dato } = this.localizar(clave);
		if (dato) {
			this.paso('insertar.repetida', { clave: dato }, { encontrado: [dato] });
			return false;
		}
		if (this.tamano + 1 > this.umbral * MAXIMO) {
			this.paso('fuera.tabla', { clave, maximo: MAXIMO });
			return false;
		}
		if (this.destinadasA(i) >= MAX_CADENA) {
			this.paso('fuera.cubeta', { clave, maximo: MAX_CADENA });
			return false;
		}
		const cubeta = this.tabla.cubetas[i];
		const vacia = cubeta.length === 0;
		const nuevo = { id: this.id('d'), v: clave, desde: 'cuenta' };
		cubeta.push(nuevo);
		this.tamano++;
		this.paso(this.vieja ? 'insertar.nueva' : vacia ? 'insertar.vacia' : 'insertar.entra', { clave: nuevo, i }, { nuevo: [nuevo] }, this.vieja ? { respuesta: 1 } : {});
		return true;
	}

	/** Claves que acabarán en una cubeta de la tabla, también las que aún están en la vieja. */
	destinadasA(i) {
		return this.claves().filter(v => v % this.tabla.cubetas.length === i).length;
	}

	quitar(cubeta, dato, i) {
		this.paso('eliminar.marca', { clave: dato, i }, { borrar: [dato] });
		cubeta.splice(cubeta.indexOf(dato), 1);
		this.tamano--;
		this.paso('eliminar.fin', { clave: { texto: dato.v }, n: this.tamano });
	}

	// ---- Decidir si toca mudarse ----------------------------------------------------

	/** Se llama al final de cada operación. que: lo que ha cambiado, o nulo si nada. */
	revisarCarga(que = null) {
		if (this.vieja && this.quedanEnVieja() === 0) {
			this.descartarVieja();
		}
		const m = this.tabla.cubetas.length;
		const carga = this.carga();
		const datos = { n: this.tamano, m, carga, umbral: this.umbral, minimo: this.umbralBajo() };
		if (this.vieja) {
			if (carga > this.umbral && que === 'insertar') {
				this.calculo = null;
				this.paso('carga.mudando', datos);
			}
		}
		else if (carga > this.umbral) {
			this.calculo = null;
			this.paso('carga.pasa', datos);
			this.mudar(m * 2);
		}
		else if (carga < this.umbralBajo() && m > MINIMO) {
			this.calculo = null;
			this.paso('carga.baja', datos);
			this.mudar(m / 2);
		}
		else {
			this.contarQueNoToca(que, datos);
		}
	}

	contarQueNoToca(que, datos) {
		this.calculo = null;
		if (que === 'insertar') {
			const justa = datos.carga === this.umbral;
			this.paso(justa ? 'carga.justa' : 'carga.bien', datos, {}, justa ? { respuesta: 1 } : {});
		}
		if (que === 'eliminar' && datos.m > MINIMO) {
			this.paso('carga.aguanta', datos);
		}
		else if (que === 'eliminar' && datos.carga < datos.minimo) {
			this.paso('carga.minima', datos);
		}
	}

	// ---- La mudanza -----------------------------------------------------------------

	mudar(m) {
		const antes = this.tabla.cubetas.length;
		this.vieja = this.tabla;
		// El dibujo le guarda este alto hasta el final, para que nada salte al irse vaciando.
		this.vieja.alto = Math.max(...this.vieja.cubetas.map(c => c.length));
		this.tabla = this.nuevaTabla(m);
		this.contar('reservas');
		this.prepararReparto();
		this.paso(m > antes ? this.textoNueva : 'nueva.pequena', { m, antes }, {}, m > antes ? { respuesta: 1 } : {});
		this.repartir();
	}

	/** Lleva la primera clave de una cubeta vieja a la que le toca en la tabla nueva. */
	mover(i, preguntar) {
		const antes = this.vieja.cubetas.length;
		const m = this.tabla.cubetas.length;
		const clave = this.vieja.cubetas[i].shift();
		const j = this.calcular(clave.v, this.tabla);
		this.tabla.cubetas[j].push(clave);
		this.contar('movimientos');
		this.historial.at(-1).v++;
		const texto = m < antes ? 'mover.junta' : j === i ? 'mover.sigue' : 'mover.cambia';
		const respuesta = { correcta: j === i ? 0 : 1, opciones: [`A la ${i}`, `A la ${i + antes}`] };
		this.paso(texto, { clave, i, j, m, antes }, { activo: [clave] }, preguntar && m > antes ? { respuesta } : {});
	}

	descartarVieja() {
		this.vieja = null;
		this.siguiente = null;
		this.calculo = null;
		this.paso('mudanza.fin', { n: this.tamano, m: this.tabla.cubetas.length, carga: this.carga() });
	}

	// ---- Consultas --------------------------------------------------------------------

	tablas() {
		return this.vieja ? [this.vieja, this.tabla] : [this.tabla];
	}

	datos() {
		return this.tablas().flatMap(t => t.cubetas.flat());
	}

	claves() {
		return this.datos().map(d => d.v);
	}

	buscarDato(clave) {
		return this.datos().find(d => d.v === clave);
	}

	quedanEnVieja() {
		return this.vieja.cubetas.flat().length;
	}

	/** Factor de carga: claves por cubeta. Durante una mudanza cuenta la tabla nueva. */
	carga() {
		return this.tamano / this.tabla.cubetas.length;
	}

	umbralBajo() {
		return this.umbral / MARGEN;
	}

	describir() {
		const contar = tabla => tabla.cubetas.map((c, i) => (c.length ? `Cubeta ${i}: ${c.map(d => d.v).join(', ')}.` : '')).filter(Boolean).join(' ') || 'Vacía.';
		const una = (nombre, tabla) => `${nombre} de ${tabla.cubetas.length} cubetas. ${contar(tabla)}`;
		return this.vieja ? `${una('Tabla vieja', this.vieja)} ${una('Tabla nueva', this.tabla)}` : una('Tabla', this.tabla);
	}
}

/** Todas las claves se mudan en la misma operación que provoca la mudanza. */
export class MudanzaDeGolpe extends TablaQueSeMuda {
	get textoNueva() {
		return 'nueva.grande';
	}

	get textoCargaCrece() {
		return 'crece';
	}

	adelantar() {}

	prepararReparto() {}

	repartir() {
		let mudadas = 0;
		this.vieja.cubetas.forEach((cubeta, i) => {
			while (cubeta.length > 0) {
				// Con dos preguntas basta: las demás claves siguen la misma cuenta.
				this.mover(i, mudadas++ < 2);
			}
		});
		this.descartarVieja();
	}
}

/** Las dos tablas conviven, y cada operación vacía una cubeta de la vieja. */
export class MudanzaPocoAPoco extends TablaQueSeMuda {
	get textoNueva() {
		return 'nueva.poco';
	}

	get textoCargaCrece() {
		return 'empieza';
	}

	prepararReparto() {
		if (this.quedanEnVieja() > 0) {
			this.siguiente = 0;
			this.saltarVacias();
		}
	}

	/** Hoy no se muda nada: de eso se encargan las operaciones que vengan. */
	repartir() {
		if (this.quedanEnVieja() === 0) {
			this.descartarVieja();
		}
	}

	saltarVacias() {
		while (this.vieja.cubetas[this.siguiente].length === 0) {
			this.siguiente++;
		}
	}

	adelantar() {
		if (!this.vieja) {
			return;
		}
		this.saltarVacias();
		const i = this.siguiente;
		const cubeta = this.vieja.cubetas[i];
		this.paso('turno', { i, k: cubeta.length }, { frontera: [`${this.vieja.id}[${i}]`, ...cubeta] });
		while (cubeta.length > 0) {
			this.mover(i, true);
		}
		if (this.quedanEnVieja() === 0) {
			this.descartarVieja();
			return;
		}
		this.saltarVacias();
		this.calculo = null;
		this.paso('turno.fin', { i, siguiente: this.siguiente });
	}
}
