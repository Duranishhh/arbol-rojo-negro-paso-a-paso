import { Modelo } from '../../../nucleo/modelo.js';

/** Con diez casillas, la huella se parte en sus dos cifras: decenas y unidades. */
export const CASILLAS = 10;
/** Siempre quedan casillas vacías: con la tabla llena, los racimos no acabarían nunca. */
export const MAXIMO = 8;

export const siguiente = p => (p + 1) % CASILLAS;
const anterior = p => (p + CASILLAS - 1) % CASILLAS;

export const huellaDe = clave => clave % (CASILLAS * 10);
const cocienteDe = huella => Math.floor(huella / 10);
const restoDe = huella => huella % 10;
/** Siempre con dos cifras, para que se vea de dónde sale cada parte. */
export const conDosCifras = huella => String(huella).padStart(2, '0');

export const resto = p => `c[${p}]`;
export const bit = (nombre, p) => `${nombre}[${p}]`;

const casillaVacia = () => ({ dato: null, ocupada: 0, continua: 0, desplazada: 0 });

/**
 * Cada casilla guarda un resto y tres bits. El dato del resto lleva además su
 * cociente, q, pero solo para el dibujo y las reglas: el filtro no lo guarda y
 * ninguna operación lo mira.
 */
export class FiltroCociente extends Modelo {
	crear() {
		this.casillas = Array.from({ length: CASILLAS }, casillaVacia);
		// Lo añadido de verdad, para comprobar si el filtro acierta.
		this.claves = [];
		// La clave que se está tratando: { clave, huella, q, dato, partida }.
		this.actual = null;
		// La casilla que se acaba de dejar libre para el resto nuevo.
		this.hueco = null;
	}

	// ---- Partir la huella -------------------------------------------------------

	empezar(valor) {
		const huella = huellaDe(valor);
		const q = cocienteDe(huella);
		this.actual = { clave: this.dato(valor), huella, q, dato: { ...this.dato(restoDe(huella)), q }, partida: false };
		this.contar('calculos');
		this.paso('huella', { clave: valor, huella: conDosCifras(huella) }, { activo: ['huella'] });
		this.actual.partida = true;
		this.paso('partir', { huella: conDosCifras(huella), q, r: restoDe(huella) }, { activo: ['cociente', this.actual.dato] });
		return this.actual;
	}

	/** Los valores que casi todos los textos necesitan. */
	datos(mas = {}) {
		const { clave, q, dato } = this.actual;
		return { clave: clave.v, q, r: dato.v, ...mas };
	}

	// ---- Encontrar un tramo -----------------------------------------------------

	/** Dónde empieza el tramo de la casilla natural q, o dónde empezará si es nuevo. */
	localizar(q, esNuevo) {
		this.contar('accesos');
		if (!this.casillas[q].desplazada) {
			this.paso('racimo.natural', this.datos(), { activo: [bit('d', q)] });
			return q;
		}
		const inicio = this.retroceder(q);
		const cuantos = this.contarTramos(inicio, q);
		return this.avanzar(inicio, cuantos, esNuevo);
	}

	/** Hacia la izquierda hasta el primer resto sin desplazar. */
	retroceder(q) {
		const vistas = [];
		let p = q;
		while (this.casillas[p].desplazada) {
			vistas.push(bit('d', p));
			p = anterior(p);
			this.contar('accesos');
		}
		this.paso('racimo.inicio', this.datos({ inicio: p }), { activo: [bit('d', p)], visitado: vistas });
		return p;
	}

	/** Cada «ocupada» a 1 avisa de un tramo, y los tramos van en el mismo orden que sus avisos. */
	contarTramos(inicio, q) {
		const avisos = [];
		for (let p = inicio; p !== siguiente(q); p = siguiente(p)) {
			if (this.casillas[p].ocupada) {
				avisos.push(p);
			}
		}
		this.paso('racimo.contar', this.datos({ inicio, n: avisos.length }), { activo: avisos.map(p => bit('o', p)) });
		return avisos.length;
	}

	/** Se salta los tramos de delante: cada uno acaba donde «continúa» vuelve a 0. */
	avanzar(inicio, cuantos, esNuevo) {
		const comienzos = [];
		let p = inicio;
		while (comienzos.length < cuantos - 1) {
			comienzos.push(bit('k', p));
			do {
				p = siguiente(p);
				this.contar('accesos');
			} while (this.casillas[p].continua);
		}
		const datos = this.datos({ inicio, n: cuantos, delante: cuantos - 1, p, otra: siguiente(p) });
		const marcas = { visitado: comienzos, activo: [resto(p)] };
		// Si el tramo ya existe, su corchete enseña dónde empieza: preguntarlo sería regalar la respuesta.
		if (esNuevo) {
			this.paso('racimo.detras', datos, marcas, { respuesta: { correcta: 1, opciones: ['En la {q}', 'En la {p}', 'En la {otra}'] } });
		} else {
			this.paso('racimo.llegar', datos, marcas);
		}
		return p;
	}

	// ---- Consultar --------------------------------------------------------------

	consultar({ valor }) {
		const { q } = this.empezar(valor);
		const { ocupada, dato } = this.casillas[q];
		this.contar('accesos');
		if (!ocupada) {
			this.paso(dato ? 'consultar.ajena' : 'consultar.vacia', this.datos({ otro: dato }), { descartado: [bit('o', q)] }, { respuesta: 0 });
			return;
		}
		this.paso('consultar.hay', this.datos(), { activo: [bit('o', q)] }, { respuesta: 1 });
		this.recorrer(this.localizar(q, false));
	}

	recorrer(inicio) {
		let p = inicio;
		do {
			const orden = this.comparar('mirar', p);
			if (orden === 'mayor') {
				return;
			}
			if (orden === 'igual') {
				this.comprobar();
				return;
			}
			p = siguiente(p);
			this.contar('accesos');
		} while (this.casillas[p].continua);
		this.paso('mirar.fin', this.datos({ p }), { descartado: [bit('k', p)] });
	}

	/** Compara el resto de una casilla con el nuestro y cuenta qué se deduce. */
	comparar(operacion, p) {
		const { dato } = this.casillas[p];
		const nuestro = this.actual.dato;
		const orden = dato.v < nuestro.v ? 'menor' : dato.v === nuestro.v ? 'igual' : 'mayor';
		const estado = { menor: 'visitado', igual: 'encontrado', mayor: operacion === 'mirar' ? 'descartado' : 'comparando' }[orden];
		this.contar('comparaciones');
		this.paso(`${operacion}.${orden}`, this.datos({ p, otro: dato }), { [estado]: [dato] }, { respuesta: ['menor', 'igual', 'mayor'].indexOf(orden) });
		return orden;
	}

	/** El filtro no puede saber si su «puede que sí» es verdad; nosotros, con la lista, sí. */
	comprobar() {
		const { clave, huella } = this.actual;
		const anadida = this.claves.find(d => d.v === clave.v);
		if (anadida) {
			this.paso('consultar.acierto', this.datos(), { encontrado: [anadida] });
			return;
		}
		const culpable = this.claves.find(d => huellaDe(d.v) === huella);
		this.paso('consultar.falso', this.datos({ otra: culpable, huella: conDosCifras(huella) }), { error: [clave], comparando: [culpable] });
	}

	// ---- Añadir -----------------------------------------------------------------

	anadir({ valor }) {
		const yaEstaba = this.claves.some(d => d.v === valor);
		if (!yaEstaba && this.claves.length >= MAXIMO) {
			this.actual = null;
			this.paso('lleno', { maximo: MAXIMO, total: CASILLAS });
			return;
		}
		const { q } = this.empezar(valor);
		const { p, primero } = this.buscarSitio(q);
		if (p === null) {
			this.repetida(yaEstaba);
			return;
		}
		if (this.casillas[p].dato) {
			this.abrirHueco(p);
		}
		this.colocar(p, primero);
		this.claves.push(this.actual.clave);
		this.paso('anadir.fin', this.datos(), { nuevo: [this.actual.clave] });
	}

	/** Dónde va el resto nuevo y si abre su tramo. Sin sitio (p nulo) si la huella ya estaba. */
	buscarSitio(q) {
		const casilla = this.casillas[q];
		const esNuevo = !casilla.ocupada;
		this.contar('accesos');
		casilla.ocupada = 1;
		this.paso(esNuevo ? 'marcar' : 'marcada', this.datos(), { [esNuevo ? 'nuevo' : 'activo']: [bit('o', q)] });
		if (!casilla.dato) {
			return { p: q, primero: true };
		}
		const inicio = this.localizar(q, esNuevo);
		return esNuevo ? { p: inicio, primero: true } : this.sitioEnTramo(inicio);
	}

	sitioEnTramo(inicio) {
		let p = inicio;
		do {
			const orden = this.comparar('sitio', p);
			if (orden === 'igual') {
				return { p: null };
			}
			if (orden === 'mayor') {
				return { p, primero: p === inicio };
			}
			p = siguiente(p);
			this.contar('accesos');
		} while (this.casillas[p].continua);
		this.paso('sitio.fin', this.datos({ p }), { activo: [bit('k', p)] });
		return { p, primero: false };
	}

	/** Corre una casilla a la derecha todo lo que hay desde p hasta la primera vacía. */
	abrirHueco(p) {
		const seMueven = [];
		let libre = p;
		while (this.casillas[libre].dato) {
			seMueven.push(libre);
			libre = siguiente(libre);
			this.contar('accesos');
		}
		const datos = this.datos({ p, libre, n: seMueven.length });
		const restos = seMueven.map(i => this.casillas[i].dato);
		this.paso('correr.antes', datos, { frontera: restos, activo: [resto(libre)] });
		for (const i of [...seMueven].reverse()) {
			const { dato, continua } = this.casillas[i];
			Object.assign(this.casillas[siguiente(i)], { dato, continua, desplazada: 1 });
			this.contar('movimientos');
		}
		Object.assign(this.casillas[p], { dato: null, continua: 0, desplazada: 0 });
		this.hueco = p;
		const daLaVuelta = seMueven.includes(CASILLAS - 1);
		this.paso(daLaVuelta ? 'correr.vuelta' : 'correr', datos, { activo: restos });
	}

	colocar(p, primero) {
		const { dato, q } = this.actual;
		const desplazada = Number(p !== q);
		// Solo hay un primero destronado si el tramo ya existía y ahora está justo detrás.
		const destronado = primero && this.empiezaDetras(p) ? siguiente(p) : null;
		Object.assign(this.casillas[p], { dato, continua: Number(!primero), desplazada });
		this.hueco = null;
		this.contar('movimientos');
		const clave = !primero ? 'colocar.sigue' : desplazada ? 'colocar.abre' : 'colocar.natural';
		this.paso(clave, this.datos({ p }), { nuevo: [dato] });
		if (destronado !== null) {
			this.casillas[destronado].continua = 1;
			this.paso('destronado', this.datos({ otro: this.casillas[destronado].dato }), { activo: [bit('k', destronado)] });
		}
	}

	/** ¿Era de este mismo tramo el resto que ha quedado detrás del hueco? */
	empiezaDetras(p) {
		return this.posicionesDe(this.actual.q).includes(siguiente(p));
	}

	repetida(yaEstaba) {
		const { clave, huella } = this.actual;
		if (yaEstaba) {
			this.paso('anadir.repetida', this.datos(), { encontrado: [this.claves.find(d => d.v === clave.v)] });
			return;
		}
		const otra = this.claves.find(d => huellaDe(d.v) === huella);
		this.claves.push(clave);
		this.paso('anadir.mismaHuella', this.datos({ otra, huella: conDosCifras(huella) }), { comparando: [otra], nuevo: [clave] });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Para el dibujo, las reglas y las pruebas -------------------------------

	posicionesDe(q) {
		return this.casillas.flatMap(({ dato }, p) => (dato?.q === q ? [p] : []));
	}

	/** De quién es una casilla. La que se acaba de abrir ya cuenta como del resto que va a entrar. */
	cocienteEn(p) {
		return p === this.hueco ? this.actual.q : this.casillas[p].dato?.q ?? null;
	}

	/** Las casillas en orden, empezando detrás de una vacía: así ningún racimo queda partido. */
	enOrden() {
		const vacia = this.casillas.findIndex((_, p) => this.cocienteEn(p) === null);
		return this.casillas.map((_, i) => (vacia + 1 + i) % CASILLAS);
	}

	/** Restos seguidos de la misma casilla natural: [{ q, posiciones }]. */
	tramos() {
		return this.agrupar((q, _, previo) => q !== previo);
	}

	/** Restos seguidos que se han ido empujando. Empieza en uno que está en su sitio. */
	racimos() {
		return this.agrupar((q, p, previo) => previo === null || (q === p && previo !== q));
	}

	agrupar(empieza) {
		const grupos = [];
		let previo = null;
		for (const p of this.enOrden()) {
			const q = this.cocienteEn(p);
			if (q !== null) {
				if (empieza(q, p, previo)) {
					grupos.push({ q, posiciones: [] });
				}
				grupos.at(-1).posiciones.push(p);
			}
			previo = q;
		}
		return grupos;
	}

	/** Las huellas que se deducen de los restos y los bits, sin mirar nada más: { posición: huella }. */
	recuperar() {
		const huellas = {};
		let avisos = [];
		let q = null;
		for (const p of this.enOrden()) {
			const { dato, ocupada, continua } = this.casillas[p];
			if (!dato) {
				avisos = [];
			}
			if (ocupada) {
				avisos.push(p);
			}
			if (dato) {
				q = continua ? q : avisos.shift() ?? null;
				huellas[p] = q === null ? null : q * 10 + dato.v;
			}
		}
		return huellas;
	}

	describir() {
		if (this.claves.length === 0) {
			return 'Filtro vacío.';
		}
		const restos = this.casillas.flatMap(({ dato }, p) => (dato ? [`casilla ${p}, resto ${dato.v} con cociente ${dato.q}`] : []));
		return `Claves añadidas: ${this.claves.map(d => d.v).join(', ')}. En la tabla: ${restos.join('; ')}.`;
	}
}
