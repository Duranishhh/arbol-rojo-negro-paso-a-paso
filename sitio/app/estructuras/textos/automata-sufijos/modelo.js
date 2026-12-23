import { Modelo } from '../../../nucleo/modelo.js';

export const MAX_LETRAS = 8;

// Las dos salidas de la decisión principal, en el orden de las opciones.
const [SIRVE, SEPARAR] = [0, 1];

const entreComillas = (escrito, id) => ({ texto: `«${escrito}»`, id });

/**
 * Autómata de sufijos. Cada estado reúne los trozos del texto que terminan en los
 * mismos sitios y se llama como el más largo de ellos:
 * { id, texto, salidas: { letra: estado }, enlace: estado, separado }.
 *
 * El enlace de sufijo lleva al final más largo que está en otro estado.
 */
export class AutomataSufijos extends Modelo {
	crear() {
		this.vaciarTodo();
		this.soltar();
	}

	vaciarTodo() {
		this.inicio = this.estado('');
		this.estados = [this.inicio];
		// El estado del texto entero.
		this.ultimo = this.inicio;
	}

	estado(texto, separado = false) {
		return { id: this.id('e'), texto, salidas: {}, enlace: null, separado };
	}

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.callado = false;
		this.buscado = null;
		this.leidas = 0;
		this.camino = [];
		this.apariciones = null;
		this.cuantos = false;
	}

	get texto() {
		return this.ultimo.texto;
	}

	/** Los estados con finales del texto, del más largo al vacío. */
	finales() {
		return this.cadena(this.ultimo);
	}

	/** Un estado y todos a los que se llega saltando por los enlaces de sufijo. */
	cadena(estado) {
		return estado ? [estado, ...this.cadena(estado.enlace)] : [];
	}

	// ---- Nombres para los textos --------------------------------------------------

	nombrar(estado) {
		return estado === this.inicio ? { texto: 'el inicio', id: estado.id } : entreComillas(estado.texto, estado.id);
	}

	/** «de» o «a» delante del nombre: del inicio, a «abc». */
	con(preposicion, estado) {
		return estado === this.inicio ? { texto: `${preposicion}l inicio`, id: estado.id } : { texto: `${preposicion} «${estado.texto}»`, id: estado.id };
	}

	// ---- Añadir letras ------------------------------------------------------------

	agregar({ letras }) {
		const caben = letras.slice(0, MAX_LETRAS - this.texto.length);
		if (letras.length > 1 && caben) {
			this.agregarSeguidas(caben);
		}
		else if (caben) {
			this.agregarLetra(caben);
		}
		if (caben.length < letras.length) {
			this.paso('lleno', { maximo: MAX_LETRAS });
		}
	}

	/** Varias letras: un paso por cada una, con el resultado. */
	agregarSeguidas(letras) {
		this.paso('seguidas.inicio', { letras: entreComillas(letras) }, { activo: [this.ultimo] });
		this.callado = true;
		for (const letra of letras) {
			const { caso, nuevo, destino, viejo } = this.agregarLetra(letra);
			const datos = { letra: entreComillas(letra), nuevo: this.nombrar(nuevo), destino: this.nombrar(destino), viejo: viejo ? this.nombrar(viejo) : '' };
			this.paso(`seguidas.${caso}`, datos, { nuevo: [nuevo, ...(viejo ? [destino] : [])] });
		}
		this.callado = false;
	}

	/** Cuenta un paso, salvo que se estén añadiendo varias letras de un tirón. */
	narrar(...paso) {
		if (!this.callado) {
			this.paso(...paso);
		}
	}

	/** Alarga el texto con una letra. Devuelve qué caso ha tocado y con quién. */
	agregarLetra(letra) {
		const nuevo = this.nacer(letra);
		const { estado, desde } = this.unirFinales(nuevo, letra);
		const resultado = estado ? this.revisarSalida({ estado, desde, nuevo, letra }) : this.letraNueva(nuevo, letra);
		this.ultimo = nuevo;
		const finales = this.finales().map(e => (e === this.inicio ? { texto: 'el inicio' } : entreComillas(e.texto)));
		this.narrar('agregar.fin', { nuevo: this.nombrar(nuevo), finales }, { encontrado: this.finales() });
		return { nuevo, ...resultado };
	}

	nacer(letra) {
		const nuevo = this.estado(this.texto + letra);
		this.estados.push(nuevo);
		this.contar('creados');
		this.narrar('agregar.nuevo', { letra: entreComillas(letra), nuevo: this.nombrar(nuevo) }, { nuevo: [nuevo] });
		return nuevo;
	}

	/**
	 * Todos los finales del texto de antes se alargan con la letra. Se recorren del
	 * más largo al más corto hasta dar con uno que ya tenía esa salida.
	 */
	unirFinales(nuevo, letra) {
		let desde = null;
		let estado = this.ultimo;
		while (estado && !estado.salidas[letra]) {
			estado.salidas[letra] = nuevo;
			this.contar('flechas');
			const datos = { letra: entreComillas(letra), nuevo: this.nombrar(nuevo), estado: this.nombrar(estado) };
			const marcas = { activo: [estado, desde && enlaceDe(desde)], nuevo: [`${estado.id}.${letra}`] };
			if (desde) {
				this.narrar('agregar.salta', { ...datos, deDesde: this.con('de', desde), aEstado: this.con('a', estado) }, marcas, { respuesta: 0 });
			}
			else {
				this.narrar(estado === this.inicio ? 'agregar.primera' : 'agregar.masLargo', { ...datos, aEstado: this.con('a', estado) }, marcas);
			}
			desde = estado;
			estado = estado.enlace;
			if (estado) {
				this.contar('saltos');
			}
		}
		return { estado, desde };
	}

	/** Nadie tenía ya esa salida: el estado nuevo no comparte finales con ningún otro. */
	letraNueva(nuevo, letra) {
		nuevo.enlace = this.inicio;
		this.narrar('enlace.nueva', { letra: entreComillas(letra), nuevo: this.nombrar(nuevo) }, { activo: [this.inicio], nuevo: [enlaceDe(nuevo)] });
		return { caso: 'nueva', destino: this.inicio };
	}

	/** Un final ya tenía esa salida. ¿Lleva justo a donde debe o a un trozo más largo? */
	revisarSalida({ estado, desde, nuevo, letra }) {
		const destino = estado.salidas[letra];
		const datos = {
			letra: entreComillas(letra), nuevo: this.nombrar(nuevo), estado: this.nombrar(estado), destino: this.nombrar(destino),
			deEstado: this.con('de', estado), deDesde: this.con('de', desde), aEstado: this.con('a', estado), esperado: entreComillas(estado.texto + letra)
		};
		const flecha = `${estado.id}.${letra}`;
		this.narrar('agregar.para', datos, { activo: [estado, enlaceDe(desde)], comparando: [flecha] }, { respuesta: 1 });
		if (destino.texto === estado.texto + letra) {
			nuevo.enlace = destino;
			this.narrar('enlace.sirve', datos, { activo: [destino], nuevo: [enlaceDe(nuevo)] }, { respuesta: SIRVE });
			return { caso: 'sirve', destino };
		}
		this.narrar('separar.motivo', datos, { comparando: [destino, flecha] }, { respuesta: SEPARAR });
		return { caso: 'separa', viejo: destino, destino: this.separar({ estado, viejo: destino, nuevo, letra, datos }) };
	}

	/** Da un estado propio a los trozos cortos de otro, que ahora terminan en más sitios. */
	separar({ estado, viejo, nuevo, letra, datos }) {
		const propio = this.estado(estado.texto + letra, true);
		propio.desde = viejo.id;
		propio.salidas = { ...viejo.salidas };
		propio.enlace = viejo.enlace;
		this.estados.push(propio);
		this.contar('creados');
		const nombres = { ...datos, propio: this.nombrar(propio), viejo: datos.destino };
		this.narrar('separar.copia', { ...nombres, deViejo: this.con('de', viejo) }, { nuevo: [propio] });
		this.redirigir({ estado, viejo, propio, letra, nombres });

		viejo.enlace = propio;
		this.narrar('separar.enlaceViejo', nombres, { activo: [propio], nuevo: [enlaceDe(viejo)] });
		nuevo.enlace = propio;
		this.narrar('separar.enlaceNuevo', nombres, { activo: [propio], nuevo: [enlaceDe(nuevo)] });
		return propio;
	}

	/** Las flechas que llegaban al estado viejo desde los finales cortos pasan al propio. */
	redirigir({ estado, viejo, propio, letra, nombres }) {
		const afectados = this.cadena(estado).filter(e => e.salidas[letra] === viejo);
		afectados.forEach((e, i) => {
			e.salidas[letra] = propio;
			this.contar('flechas');
			if (i > 0) {
				this.contar('saltos');
			}
			const marcas = { activo: [e, i > 0 && enlaceDe(afectados[i - 1])].filter(Boolean), nuevo: [`${e.id}.${letra}`] };
			this.narrar(i === 0 ? 'separar.flecha' : 'separar.otraFlecha', { ...nombres, estado: this.nombrar(e), deEstado: this.con('de', e) }, marcas);
		});
	}

	// ---- Buscar un trozo ----------------------------------------------------------

	buscar({ letras }) {
		this.empezarBusqueda(letras);
		this.paso('buscar.inicio', { trozo: entreComillas(letras) }, { activo: [this.inicio] });
		if (this.leer(letras, true)) {
			const estado = this.camino.at(-1);
			const datos = { trozo: entreComillas(letras), estado: this.nombrar(estado) };
			const clave = this.finales().includes(estado) ? 'buscar.final' : estado.texto === letras ? 'buscar.si' : 'buscar.siDentro';
			this.paso(clave, datos, { ...this.recorrido(), encontrado: [estado] }, clave === 'buscar.siDentro' ? { respuesta: 0 } : {});
		}
		this.soltar();
	}

	empezarBusqueda(letras) {
		this.buscado = [...letras].map(letra => this.dato(letra));
		this.camino = [this.inicio];
	}

	/** Sigue una flecha por letra. Si falta alguna, lo cuenta y devuelve false. */
	leer(letras, despacio) {
		for (const letra of letras) {
			const estado = this.camino.at(-1);
			const destino = estado.salidas[letra];
			const datos = {
				letra: entreComillas(letra, this.buscado[this.leidas].id), trozo: entreComillas(letras), leido: entreComillas(letras.slice(0, this.leidas)),
				deEstado: this.con('de', estado), DeEstado: this.con('De', estado)
			};
			if (!destino) {
				this.paso(this.leidas === 0 ? 'buscar.faltaPrimera' : 'buscar.falta', datos, { ...this.recorrido(), activo: [estado], error: [this.buscado[this.leidas]] });
				return false;
			}
			this.camino = [...this.camino, destino];
			this.leidas++;
			this.contar('flechas');
			if (despacio) {
				this.paso('buscar.sigue', { ...datos, destino: this.nombrar(destino), leido: entreComillas(letras.slice(0, this.leidas)) }, { ...this.recorrido(), activo: [destino] });
			}
		}
		return true;
	}

	/** Las flechas por las que se ha pasado. */
	recorrido() {
		return { solucion: this.camino.slice(1).map((_, i) => `${this.camino[i].id}.${this.buscado[i].v}`) };
	}

	// ---- Contar las veces que aparece un trozo ------------------------------------

	contarApariciones({ letras }) {
		this.empezarBusqueda(letras);
		this.apariciones = [];
		this.paso('apariciones.inicio', { trozo: entreComillas(letras) }, { activo: [this.inicio] });
		if (this.leer(letras, false)) {
			const estado = this.camino.at(-1);
			this.paso('apariciones.llega', { trozo: entreComillas(letras), estado: this.nombrar(estado) }, { ...this.recorrido(), activo: [estado] });
			this.reunir(estado, letras.length);
			this.paso('apariciones.fin', { trozo: entreComillas(letras), cuantas: this.apariciones.length }, { encontrado: [estado] });
		}
		this.soltar();
	}

	/**
	 * Cada estado que nació al añadir una letra marca un sitio donde termina el
	 * trozo; los que se separaron de otro no marcan ninguno. Después se miran los
	 * estados que enlazan con él, porque también terminan ahí.
	 */
	reunir(estado, largo, anterior = null) {
		const fin = estado.texto.length;
		const datos = { estado: this.nombrar(estado), hasta: anterior ? this.nombrar(anterior) : '', fin };
		const marcas = { activo: [estado], ...(anterior ? { comparando: [enlaceDe(estado)] } : {}) };
		this.contar('visitas');
		if (estado.separado) {
			this.paso(anterior ? 'apariciones.pasa' : 'apariciones.separado', datos, marcas);
		}
		else {
			this.apariciones.push({ id: `v${fin}`, desde: fin - largo, hasta: fin });
			this.paso(anterior ? 'apariciones.otra' : 'apariciones.propia', datos, marcas);
		}
		this.estados.filter(e => e.enlace === estado).sort((a, b) => a.texto.length - b.texto.length).forEach(e => this.reunir(e, largo, estado));
	}

	// ---- Contar trozos distintos --------------------------------------------------

	contarTrozos() {
		if (this.texto === '') {
			this.paso('vacio');
			return;
		}
		const estado = this.estados.reduce((mejor, e) => (this.trozosDe(e).length > this.trozosDe(mejor).length ? e : mejor));
		const clave = this.trozosDe(estado).length > 1 ? 'trozos.ejemplo' : 'trozos.unoCadaUno';
		this.paso(clave, { estado: this.nombrar(estado), trozos: this.trozosDe(estado).map(t => entreComillas(t)), aEnlace: this.con('a', estado.enlace) }, { activo: [estado], comparando: [enlaceDe(estado)] });
		this.cuantos = true;
		this.paso('trozos.todos');
		const total = this.trozos().length;
		const n = this.texto.length;
		this.paso('trozos.fin', { total, posibles: n * (n + 1) / 2, repetidos: n * (n + 1) / 2 - total });
		this.soltar();
	}

	/** Los trozos de un estado: su nombre y sus finales, hasta llegar al largo del enlace. */
	trozosDe(estado) {
		const corto = estado.enlace ? estado.enlace.texto.length : estado.texto.length;
		return Array.from({ length: estado.texto.length - corto }, (_, i) => estado.texto.slice(i));
	}

	trozos() {
		return this.estados.flatMap(e => this.trozosDe(e));
	}

	vaciar() {
		this.vaciarTodo();
		this.paso('vaciar', {}, { activo: [this.inicio] });
	}

	/** El estado al que se llega leyendo un trozo, o undefined si falta una flecha. */
	seguir(trozo) {
		return [...trozo].reduce((estado, letra) => estado?.salidas[letra], this.inicio);
	}

	describir() {
		if (this.estados.length === 1) {
			return 'Texto vacío: solo está el estado de inicio.';
		}
		const flechas = this.estados.reduce((suma, e) => suma + Object.keys(e.salidas).length, 0);
		// Mientras se añade una letra hay un estado más largo que el texto de antes.
		if (this.estados.some(e => e.texto.length > this.texto.length)) {
			return `Añadiendo una letra al texto ${this.texto ? `«${this.texto}»` : 'vacío'}. Estados, con el inicio: ${this.estados.length}. Flechas: ${flechas}.`;
		}
		return `Texto «${this.texto}». Estados, con el inicio: ${this.estados.length}. Flechas: ${flechas}. Trozos distintos: ${this.trozos().length}.`;
	}
}

const enlaceDe = estado => `${estado.id}.sufijo`;
