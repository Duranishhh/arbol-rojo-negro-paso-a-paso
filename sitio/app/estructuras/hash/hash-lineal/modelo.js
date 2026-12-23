import { Modelo } from '../../../nucleo/modelo.js';

/** Lo que admite el dibujo: cubetas en total y páginas de desbordamiento colgadas de cada una. */
const MAX_CUBETAS = 16;
const MAX_COLGADAS = 2;
/** Ocupación que dispara una división cuando se controla por ella. */
export const LIMITE = 80;

/**
 * Hash lineal de Litwin. La tabla crece de cubeta en cubeta, por turno: siempre se
 * divide la que toca, no la que se ha llenado. A cambio no hace falta directorio, y
 * lo que no cabe espera en páginas de desbordamiento a que le llegue el turno.
 *
 * inicio: cubetas al empezar la ronda. Con eso y el turno se sabe todo: las que van
 * antes del turno ya están divididas y usan el resto entre el doble.
 * Cada cubeta es una página { claves, sig }, y de sig cuelgan las de desbordamiento.
 */
export class HashLineal extends Modelo {
	crear({ cubetas = 4, capacidad = 4, disparo = 'desborda' } = {}) {
		this.minimo = cubetas;
		this.capacidad = capacidad;
		this.disparo = disparo;
		this.ronda = 1;
		this.inicio = cubetas;
		this.turno = 0;
		this.cubetas = Array.from({ length: cubetas }, () => this.pagina());
		// La clave de la operación en curso y las cuentas hechas con ella.
		this.calculo = null;
		// Durante una división: la cubeta que se divide y entre cuánto se reparte.
		this.reparto = null;
	}

	pagina() {
		return { id: this.id('p'), claves: [], sig: null };
	}

	// ---- De la clave a su cubeta ------------------------------------------------

	cubetaDe(clave) {
		const resto = clave % this.inicio;
		return resto < this.turno ? clave % (2 * this.inicio) : resto;
	}

	/** Hace la cuenta y, si la cubeta que sale ya está dividida, la repite entre el doble. */
	calcular(clave) {
		const { inicio, turno } = this;
		const resto = clave % inicio;
		this.calculo = { dato: this.dato(clave), cuentas: [{ entre: inicio, resto }] };
		this.contar('calculos');
		const datos = { clave: this.calculo.dato, inicio, doble: 2 * inicio, resto, turno, otra: resto + inicio };
		const marcas = { activo: [`num[${resto}]`] };
		if (resto >= turno) {
			this.paso('cuenta.basta', datos, marcas, turno > 0 ? { respuesta: 0 } : {});
			return resto;
		}
		this.paso('cuenta.noBasta', datos, marcas, { respuesta: 1 });
		const i = clave % (2 * inicio);
		this.calculo.cuentas.push({ entre: 2 * inicio, resto: i });
		this.contar('calculos');
		this.paso('cuenta.doble', { ...datos, i }, { activo: [`num[${i}]`] }, { respuesta: i === resto ? 0 : 1 });
		return i;
	}

	// ---- Páginas ----------------------------------------------------------------

	/** La cubeta y todo lo que cuelga de ella. */
	paginas(i) {
		const todas = [];
		for (let p = this.cubetas[i]; p; p = p.sig) {
			todas.push(p);
		}
		return todas;
	}

	clavesDe(i) {
		return this.paginas(i).flatMap(p => p.claves);
	}

	/** Coloca las claves desde esa página. Las que no caben pasan a las que cuelgan de ella. */
	colocar(pagina, claves) {
		pagina.claves = claves.slice(0, this.capacidad);
		const resto = claves.slice(this.capacidad);
		if (resto.length > 0 && !pagina.sig) {
			pagina.sig = this.pagina();
		}
		if (pagina.sig) {
			this.colocar(pagina.sig, resto);
		}
	}

	/** Suelta las páginas colgadas que se han quedado vacías, que son siempre las últimas. */
	liberarVacias(i) {
		const paginas = this.paginas(i);
		const usadas = paginas.filter((p, k) => k === 0 || p.claves.length > 0);
		const sobran = paginas.length - usadas.length;
		if (sobran > 0) {
			usadas.at(-1).sig = null;
			this.paso(sobran === 1 ? 'liberar.una' : 'liberar.varias', { i }, { activo: [this.cubetas[i]] });
		}
	}

	// ---- Buscar -----------------------------------------------------------------

	buscar({ clave }) {
		const i = this.calcular(clave);
		const dato = this.leer(i, clave);
		if (dato) {
			this.paso('buscar.si', { clave: dato, i, lecturas: this.cuenta.lecturas }, { encontrado: [dato] });
		}
		this.terminar();
	}

	/** Lee la cubeta y, si hace falta, lo que cuelga de ella. Devuelve el dato o cuenta que no está. */
	leer(i, clave) {
		const paginas = this.paginas(i);
		for (const [k, pagina] of paginas.entries()) {
			this.contar('lecturas');
			const dato = pagina.claves.find(d => d.v === clave);
			if (dato) {
				return dato;
			}
			if (pagina.sig) {
				this.paso(k === 0 ? 'buscar.sigue' : 'buscar.sigueMas', { clave: this.calculo.dato, i }, { descartado: paginas.slice(0, k + 1), activo: [pagina.sig] });
			}
		}
		this.paso('buscar.no', { clave: this.calculo.dato, i, lecturas: this.cuenta.lecturas }, { descartado: paginas }, { respuesta: 1 });
		return null;
	}

	// ---- Insertar ---------------------------------------------------------------

	insertar({ clave }) {
		const i = this.calcular(clave);
		const paginas = this.paginas(i);
		const repetida = this.clavesDe(i).find(d => d.v === clave);
		// Para saber que es nueva hay que leerlo todo; si ya estaba, se para al encontrarla.
		this.contar('lecturas', repetida ? paginas.findIndex(p => p.claves.includes(repetida)) + 1 : paginas.length);
		if (repetida) {
			this.paso('insertar.repetida', { clave: repetida, i }, { encontrado: [repetida] });
		}
		else {
			const como = this.guardar(i);
			if (como !== 'fuera' && this.tocaDividir(como)) {
				this.crecer(i);
			}
		}
		this.terminar();
	}

	/** Mete la clave en la primera página con sitio o cuelga una nueva. Dice cuál de las dos cosas, o 'fuera'. */
	guardar(i) {
		const { dato } = this.calculo;
		const paginas = this.paginas(i);
		const ultima = paginas.at(-1);
		const nuevo = this.copia(dato);
		if (ultima.claves.length < this.capacidad) {
			ultima.claves.push(nuevo);
			this.paso(paginas.length === 1 ? 'insertar.cabe' : 'insertar.cabeColgada', { clave: nuevo, i }, { nuevo: [nuevo] }, paginas.length === 1 ? {} : { respuesta: 0 });
			return 'cabe';
		}
		if (paginas.length > MAX_COLGADAS) {
			this.paso('insertar.tope', { clave: dato, i }, { error: paginas });
			return 'fuera';
		}
		ultima.sig = this.pagina();
		ultima.sig.claves.push(nuevo);
		this.contar('reservas');
		this.paso('insertar.cuelga', { clave: nuevo, i }, { nuevo: [nuevo, ultima.sig] }, { respuesta: 0 });
		return 'cuelga';
	}

	tocaDividir(como) {
		return this.disparo === 'desborda' ? como === 'cuelga' : this.ocupacion() > LIMITE;
	}

	/** Claves guardadas, en tanto por ciento de las que caben sin desbordar. */
	ocupacion(cubetas = this.cubetas.length) {
		return Math.round(100 * this.claves().length / (cubetas * this.capacidad));
	}

	// ---- Crecer -----------------------------------------------------------------

	/** Divide la cubeta del turno, haya caído donde haya caído la clave. */
	crecer(donde) {
		const { turno } = this;
		// La clave ya está dentro: su cuenta deja de hacer falta.
		this.calculo = null;
		if (this.cubetas.length === MAX_CUBETAS) {
			this.paso('crecer.tope', { maximo: MAX_CUBETAS });
			return;
		}
		const motivo = this.disparo === 'desborda' ? 'desborda' : 'ocupacion';
		const coincide = donde === turno;
		this.paso(`turno.${motivo}${coincide ? '.misma' : ''}`, { donde, turno, ocupacion: this.ocupacion(), limite: LIMITE }, { activo: ['puntero:turno', this.cubetas[turno]] }, coincide ? {} : { respuesta: 1 });
		this.dividir(turno);
	}

	dividir(vieja) {
		const nueva = this.cubetas.length;
		const doble = 2 * this.inicio;
		const habiaColgadas = Boolean(this.cubetas[vieja].sig);
		const n = this.clavesDe(vieja).length;
		this.cubetas.push(this.pagina());
		this.contar('divisiones');
		const marcas = { nuevo: [this.cubetas[nueva]] };
		if (n === 0) {
			this.paso('dividir.crearVacia', { vieja, nueva }, marcas);
		}
		else {
			this.reparto = { vieja, nueva, doble };
			this.paso(habiaColgadas ? 'dividir.crearColgadas' : 'dividir.crear', { vieja, nueva, doble, n }, marcas, { respuesta: this.destinos(vieja, nueva) });
			this.repartir(vieja, nueva, doble);
			this.reparto = null;
		}
		this.avanzar(vieja, nueva);
	}

	/** La pregunta de dónde pueden acabar las claves de la cubeta que se divide. */
	destinos(vieja, nueva) {
		return { correcta: 1, opciones: ['En cualquier cubeta de la tabla', `Solo en la ${vieja} o en la ${nueva}`, `En la ${vieja} o en la ${vieja + 1}`] };
	}

	repartir(vieja, nueva, doble) {
		const todas = this.clavesDe(vieja);
		const pasan = todas.filter(d => d.v % doble === nueva);
		const quedan = todas.filter(d => d.v % doble === vieja);
		this.colocar(this.cubetas[vieja], quedan);
		this.colocar(this.cubetas[nueva], pasan);
		this.contar('movimientos', pasan.length);
		const clave = pasan.length === 0 ? 'repartir.ninguna' : quedan.length === 0 ? 'repartir.todas' : 'repartir';
		this.paso(clave, { vieja, nueva, doble, pasan, quedan, n: todas.length }, { activo: pasan });
		this.liberarVacias(vieja);
	}

	/** El turno pasa a la siguiente. Tras la última de la ronda, vuelve a la 0 y la ronda es el doble de larga. */
	avanzar(vieja, nueva) {
		this.turno++;
		if (this.turno < this.inicio) {
			this.paso('turno.avanza', { turno: this.turno, vieja, nueva, doble: 2 * this.inicio }, { activo: ['puntero:turno'] });
			return;
		}
		this.ronda++;
		this.inicio *= 2;
		this.turno = 0;
		this.paso('ronda.nueva', { inicio: this.inicio, vieja }, { activo: ['puntero:turno'] }, { respuesta: 1 });
	}

	// ---- Insertar varias ----------------------------------------------------------

	/** Añade muchas de una vez, con un solo paso por clave. */
	cargar({ claves }) {
		for (const clave of claves) {
			const antes = { cubetas: this.cubetas.length, colgadas: this.colgadas(), dividida: this.turno, repetida: this.valores().includes(clave) };
			this.enSilencio(() => this.insertar({ clave }));
			const dato = this.claves().find(d => d.v === clave);
			this.paso(this.resultado(antes, dato), {
				clave: dato || { texto: clave }, i: this.cubetaDe(clave), dividida: antes.dividida, nueva: antes.cubetas
			}, { [antes.repetida ? 'encontrado' : dato ? 'nuevo' : 'error']: [dato || this.cubetas[this.cubetaDe(clave)]] });
		}
		this.paso('cargar.fin', { claves: this.claves().length, cubetas: this.cubetas.length, colgadas: this.colgadas() });
	}

	resultado({ cubetas, colgadas, repetida }, dato) {
		if (repetida) { return 'cargar.repetida'; }
		if (!dato) { return 'cargar.tope'; }
		if (this.cubetas.length > cubetas) { return 'cargar.divide'; }
		return this.colgadas() > colgadas ? 'cargar.cuelga' : 'cargar.cabe';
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

	// ---- Eliminar -----------------------------------------------------------------

	eliminar({ clave }) {
		const i = this.calcular(clave);
		const dato = this.leer(i, clave);
		if (dato) {
			this.paso('eliminar.esta', { clave: dato, i }, { borrar: [dato] });
			this.quitar(i, dato);
			this.calculo = null;
			this.encoger();
		}
		this.terminar();
	}

	/** La última clave de la cubeta, si es otra, tapa el hueco, para que solo la última página pueda estar a medias. */
	quitar(i, dato) {
		const claves = this.clavesDe(i);
		const ultima = claves.at(-1);
		const colgada = this.paginas(i).at(-1).claves.includes(dato) === false;
		const como = dato === ultima ? 'eliminar.sale' : colgada ? 'eliminar.tapaColgada' : 'eliminar.tapa';
		this.colocar(this.cubetas[i], claves.slice(0, -1).map(d => (d === dato ? ultima : d)));
		const quedan = claves.length - 1;
		this.paso(como, { clave: { texto: dato.v }, i, ultima, quedan }, dato === ultima ? {} : { activo: [ultima] });
		this.liberarVacias(i);
	}

	/** Lo contrario de dividir: si la última cubeta está vacía, sobra, y el turno retrocede. */
	encoger() {
		while (this.sobraLaUltima()) {
			const ultima = this.cubetas.length - 1;
			this.paso('encoger.sobra', { ultima, pareja: ultima - (this.turno === 0 ? this.inicio / 2 : this.inicio) }, { borrar: [this.cubetas[ultima]] });
			this.cubetas.pop();
			if (this.turno === 0) {
				this.ronda--;
				this.inicio /= 2;
				this.turno = this.inicio;
			}
			this.turno--;
			this.contar('fusiones');
			this.paso('encoger', { turno: this.turno, inicio: this.inicio, cubetas: this.cubetas.length }, { activo: ['puntero:turno'] });
		}
	}

	sobraLaUltima() {
		const quedarian = this.cubetas.length - 1;
		if (quedarian < this.minimo || this.cubetas.at(-1).claves.length > 0) {
			return false;
		}
		// Si crece por ocupación, no se encoge para tener que volver a crecer enseguida.
		return this.disparo === 'desborda' || this.ocupacion(quedarian) <= LIMITE;
	}

	// ---- Lo demás -------------------------------------------------------------------

	vaciar() {
		this.crear({ cubetas: this.minimo, capacidad: this.capacidad, disparo: this.disparo });
		this.paso('vaciar', { cubetas: this.minimo });
	}

	terminar() {
		this.calculo = null;
	}

	claves() {
		return this.cubetas.flatMap((_, i) => this.clavesDe(i));
	}

	valores() {
		return this.claves().map(d => d.v);
	}

	/** Páginas de desbordamiento que hay en total. */
	colgadas() {
		return this.cubetas.reduce((n, _, i) => n + this.paginas(i).length - 1, 0);
	}

	describir() {
		const cubetas = this.cubetas.map((_, i) => {
			const [primera, ...colgadas] = this.paginas(i).map(p => p.claves.map(d => d.v));
			const resto = colgadas.flat();
			return `Cubeta ${i}: ${primera.join(', ') || 'vacía'}${resto.length ? `; en desbordamiento, ${resto.join(', ')}` : ''}.`;
		});
		return `Ronda ${this.ronda}, le toca dividirse a la cubeta ${this.turno}. ${cubetas.join(' ')}`;
	}
}
