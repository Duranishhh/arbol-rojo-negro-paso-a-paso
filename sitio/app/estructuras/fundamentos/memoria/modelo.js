import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const BYTES = 4;
export const NULO = 'nulo';
export const NOMBRES = ['p', 'q', 'r'];

const BASE = 100;
const HUECOS = 5;
// Los sitios se reparten salteados a propósito: en la memoria de verdad, dos
// nodos pedidos seguidos no tienen por qué quedar juntos ni en orden.
const REPARTO = [1, 3, 0, 4, 2];

/**
 * Nodos sueltos en memoria. Cada nodo ocupa un hueco de dos casillas: dato y
 * enlace. Punteros y enlaces guardan direcciones, no objetos:
 *   { id, v: 108 o «nulo», espera: { id, v } del nodo que había al guardarla }
 * Con «espera» se sabe si la dirección sigue siendo de quien era.
 */
export class MemoriaDinamica extends Modelo {
	crear() {
		this.nodos = [];
		this.punteros = {};
		for (const nombre of NOMBRES) {
			this.punteros[nombre] = this.enlaceNulo();
		}
		this.libres = [...REPARTO];
		// Lo que queda escrito en los huecos ya liberados.
		this.restos = Array(HUECOS).fill(null);
		// Nodos perdidos y enlaces colgantes que ya se han contado al alumno.
		this.sabidos = [];
	}

	// ---- Direcciones ----------------------------------------------------------

	direccion(hueco) {
		return BASE + hueco * 2 * BYTES;
	}

	enlaceNulo() {
		return { id: this.id('d'), v: NULO, espera: null };
	}

	/** El nodo que vive en la dirección que guarda un enlace, o null. */
	destino(enlace) {
		return this.nodos.find(n => this.direccion(n.hueco) === enlace?.v) || null;
	}

	/** Lleva a unas casillas que ya no son del nodo que se guardó. */
	cuelga(enlace) {
		return Boolean(enlace) && enlace.v !== NULO && this.destino(enlace)?.id !== enlace.espera.id;
	}

	/** Los nodos a los que se llega saliendo de los punteros con nombre. */
	alcanzables() {
		const vistos = new Set();
		for (const nombre of NOMBRES) {
			for (let n = this.destino(this.punteros[nombre]); n && !vistos.has(n); n = this.destino(n.sig)) {
				vistos.add(n);
			}
		}
		return vistos;
	}

	perdidos() {
		const vistos = this.alcanzables();
		return this.nodos.filter(n => !vistos.has(n));
	}

	/** Quién guarda direcciones: los tres punteros y el enlace de cada nodo. */
	guardianes() {
		return [
			...NOMBRES.map(nombre => ({ enlace: this.punteros[nombre], nombre, pieza: `puntero:${nombre}` })),
			...this.nodos.filter(n => n.sig).map(n => ({ enlace: n.sig, nombre: this.fichaEnlace(n).texto, pieza: `${n.id}.sig` }))
		];
	}

	// ---- Marcas ---------------------------------------------------------------

	/** Lo perdido y lo colgante sigue señalado mientras no se arregle. */
	paso(clave, datos = {}, marcas = {}, extra = {}) {
		const perdidos = this.perdidos().filter(n => this.sabidos.includes(n.id)).flatMap(n => this.piezasDe(n));
		const colgantes = this.guardianes().filter(g => this.cuelga(g.enlace) && this.sabidos.includes(g.enlace.id)).flatMap(g => [g.enlace, g.pieza]);
		super.paso(clave, datos, { error: [...perdidos, ...colgantes], ...marcas }, extra);
	}

	/** Un nodo se ve dos veces: como caja y como dos casillas. */
	piezasDe(n) {
		return [n, `m[${2 * n.hueco}]`, `m[${2 * n.hueco + 1}]`];
	}

	ficha(nombre) {
		return { texto: nombre, id: `puntero:${nombre}` };
	}

	fichaEnlace(n) {
		return { texto: `el enlace de ${mostrar(n.v)}`, id: `${n.id}.sig` };
	}

	// ---- Reservar -------------------------------------------------------------

	reservar({ valor, puntero }) {
		if (this.libres.length === 0) {
			const perdidos = this.perdidos();
			this.paso(perdidos.length ? 'reservar.llenaDePerdidos' : 'reservar.llena', { perdidos, n: perdidos.length });
			return;
		}
		const nodo = { id: this.id(), v: valor, hueco: this.libres.shift(), dato: null, sig: null };
		const dir = this.direccion(nodo.hueco);
		this.nodos.push(nodo);
		this.contar('reservas');
		this.paso('reservar.sitio', { a: dir, b: dir + BYTES }, { nuevo: this.piezasDe(nodo) });

		this.restos[nodo.hueco] = null;
		nodo.dato = this.dato(valor);
		nodo.sig = this.enlaceNulo();
		this.paso('reservar.escribe', { valor: nodo, a: dir, b: dir + BYTES }, { nuevo: this.piezasDe(nodo) });

		const enlace = { id: this.id('d'), v: dir, espera: { id: nodo.id, v: valor }, desde: `m[${2 * nodo.hueco}]` };
		this.cambiar(this.punteros, puntero, enlace, 'reservar.apunta', { quien: this.ficha(puntero), dir, nodo });
	}

	// ---- Cambiar lo que guarda un puntero o un enlace ---------------------------

	redirigir({ puntero, destino }) {
		const origen = this.leerDestino(destino);
		if (!origen) {
			return;
		}
		const { enlace, de } = origen;
		const datos = { quien: this.ficha(puntero), origen: this.ficha(destino), de, ...this.datosDe(enlace) };
		const clave = enlace.v === NULO ? 'redirigir.nulo' : this.cuelga(enlace) ? 'copiar.colgante' : de ? 'redirigir.siguiente' : 'redirigir.puntero';
		this.cambiar(this.punteros, puntero, enlace, clave, datos);
	}

	enlazar({ puntero, destino }) {
		const nodo = this.llegar(this.punteros[puntero], this.ficha(puntero));
		if (!nodo) {
			return;
		}
		this.paso('enlazar.llega', { quien: this.ficha(puntero), dir: this.punteros[puntero].v, de: nodo }, { activo: [nodo] });
		const origen = this.leerDestino(destino);
		if (!origen) {
			return;
		}
		const { enlace } = origen;
		const lleva = this.destino(enlace);
		const clave = enlace.v === NULO ? 'enlazar.nulo' : this.cuelga(enlace) ? 'copiar.colgante' : lleva === nodo ? 'enlazar.mismo' : 'enlazar.nodo';
		this.cambiar(nodo, 'sig', enlace, clave, { quien: this.fichaEnlace(nodo), de: nodo, ...this.datosDe(enlace) });
	}

	datosDe(enlace) {
		return { dir: enlace.v, nodo: this.destino(enlace), viejo: enlace.espera && { texto: enlace.espera.v } };
	}

	/**
	 * Lo que hay que copiar para acabar en ese destino: el contenido de un
	 * puntero («q»), el del enlace de su nodo («q.sig») o nulo.
	 */
	leerDestino(destino) {
		if (destino === NULO) {
			return { enlace: this.enlaceNulo() };
		}
		const [nombre, campo] = destino.split('.');
		if (!campo) {
			return { enlace: this.copiarEnlace(this.punteros[nombre]) };
		}
		const de = this.llegar(this.punteros[nombre], this.ficha(nombre));
		return de && { enlace: this.copiarEnlace(de.sig), de };
	}

	copiarEnlace(enlace) {
		return { ...this.copia(enlace), espera: enlace.espera };
	}

	/** Escribe la dirección y avisa si algún nodo se queda sin camino. */
	cambiar(donde, campo, enlace, clave, datos) {
		const viejo = donde[campo];
		if (viejo.v === enlace.v && viejo.espera?.id === enlace.espera?.id) {
			this.paso(enlace.v === NULO ? 'copiar.igualNulo' : 'copiar.igual', { quien: datos.quien, dir: enlace.v });
			return;
		}
		const antes = this.destino(viejo);
		donde[campo] = enlace;
		this.contar('enlaces');
		if (this.cuelga(enlace)) {
			this.sabidos.push(enlace.id);
		}
		// Solo hay algo que predecir si se deja de señalar a un nodo.
		const respuesta = antes && antes !== this.destino(enlace) ? { respuesta: this.alcanzables().has(antes) ? 1 : 0 } : {};
		const pieza = donde === this.punteros ? `puntero:${campo}` : `${donde.id}.sig`;
		this.paso(clave, { ...datos, antes }, { activo: [enlace, pieza] }, respuesta);
		this.avisarPerdidos();
	}

	avisarPerdidos() {
		const nuevos = this.perdidos().filter(n => !this.sabidos.includes(n.id));
		if (nuevos.length === 0) {
			return;
		}
		this.sabidos.push(...nuevos.map(n => n.id));
		this.paso(nuevos.length === 1 ? 'perdido.uno' : 'perdido.varios', { nodo: nuevos[0], dir: this.direccion(nuevos[0].hueco), nodos: nuevos });
	}

	// ---- Seguir ---------------------------------------------------------------

	/** Va a la dirección que guarda un enlace. Cuenta lo que pase si no es buena. */
	llegar(enlace, quien, visitados = []) {
		if (enlace.v === NULO) {
			this.paso('llegar.nulo', { quien }, { activo: [enlace] });
			return null;
		}
		const nodo = this.destino(enlace);
		if (!this.cuelga(enlace)) {
			return nodo;
		}
		const datos = { quien, dir: enlace.v, viejo: { texto: enlace.espera.v }, nuevo: nodo };
		if (!nodo) {
			this.paso('llegar.colgante', datos, { visitado: visitados });
			return null;
		}
		this.paso('llegar.ajeno', datos, { visitado: visitados, comparando: [nodo] });
		return nodo;
	}

	seguir({ puntero }) {
		let n = this.llegar(this.punteros[puntero], this.ficha(puntero));
		if (!n) {
			return;
		}
		const vistos = [n];
		this.contar('saltos');
		this.paso('seguir.empieza', { quien: this.ficha(puntero), dir: this.direccion(n.hueco), nodo: n }, { activo: this.piezasDe(n) });
		while (n.sig.v !== NULO) {
			const de = n;
			n = this.llegar(de.sig, this.fichaEnlace(de), vistos);
			if (!n) {
				return;
			}
			if (vistos.includes(n)) {
				this.paso('seguir.vuelta', { de, nodo: n }, { visitado: vistos, activo: [`${de.id}.sig`, n] });
				return;
			}
			this.contar('saltos');
			this.paso('seguir.salta', { de, dir: this.direccion(n.hueco), nodo: n }, { visitado: vistos, activo: [...this.piezasDe(n), `${de.id}.sig`] });
			vistos.push(n);
		}
		this.paso('seguir.fin', { de: n, valores: vistos.map(x => x.v) }, { visitado: vistos });
	}

	// ---- Liberar --------------------------------------------------------------

	liberar({ puntero }) {
		const nodo = this.llegar(this.punteros[puntero], this.ficha(puntero));
		if (!nodo) {
			return;
		}
		const dir = this.direccion(nodo.hueco);
		const datos = { quien: this.ficha(puntero), nodo: { texto: nodo.v }, dir };
		this.paso('liberar.elegido', { ...datos, nodo, b: dir + BYTES }, { borrar: this.piezasDe(nodo) });
		this.devolver(nodo);
		this.paso('liberar.libres', datos, {}, { respuesta: 0 });

		const colgantes = this.guardianes().filter(g => g.enlace.v === dir);
		this.sabidos.push(...colgantes.map(g => g.enlace.id));
		this.paso(colgantes.length === 1 ? 'liberar.cuelga' : 'liberar.cuelgan', { ...datos, quienes: colgantes.map(g => g.nombre) });
		this.avisarPerdidos();
	}

	/** Las casillas quedan libres, pero lo escrito no se borra. */
	devolver(nodo) {
		this.nodos = this.nodos.filter(n => n !== nodo);
		this.restos[nodo.hueco] = nodo;
		// El último sitio que se devuelve es el primero que se vuelve a dar.
		this.libres.unshift(nodo.hueco);
		this.contar('liberados');
	}

	recoger() {
		const vivos = [...this.alcanzables()];
		const perdidos = this.perdidos();
		this.paso(vivos.length ? 'recoger.marca' : 'recoger.nadie', { vivos, n: vivos.length }, { visitado: vivos });
		if (perdidos.length === 0) {
			this.paso('recoger.nada', {}, { visitado: vivos });
			return;
		}
		perdidos.forEach(n => this.devolver(n));
		this.paso('recoger.barre', { perdidos: perdidos.map(n => n.v), n: perdidos.length }, { visitado: vivos });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Explicar el dibujo -----------------------------------------------------

	explicar() {
		const primero = [...this.alcanzables()][0] || this.nodos[0];
		this.paso('explicar.memoria');
		if (!primero) {
			this.paso('explicar.vacia', {}, { activo: NOMBRES.map(n => `caja:${n}`) });
			return;
		}
		const dir = this.direccion(primero.hueco);
		this.paso('explicar.direccion', { dato: primero.dato, dir }, { activo: [`m[${2 * primero.hueco}]`] });
		this.paso('explicar.nodo', { dato: primero, a: dir, b: dir + BYTES }, { activo: this.piezasDe(primero) });
		const conEnlace = this.nodos.find(n => this.destino(n.sig) && !this.cuelga(n.sig));
		if (conEnlace) {
			const b = this.destino(conEnlace.sig);
			this.paso('explicar.enlace', { a: conEnlace, dir: conEnlace.sig.v, b }, { activo: [conEnlace.sig, `${conEnlace.id}.sig`], comparando: [`m[${2 * b.hueco}]`, b] });
		}
		const ultimo = this.nodos.find(n => n.sig.v === NULO);
		if (ultimo) {
			this.paso('explicar.nulo', { nodo: ultimo }, { activo: [ultimo, ultimo.sig] });
		}
		const nombre = NOMBRES.find(p => this.destino(this.punteros[p]) && !this.cuelga(this.punteros[p]));
		if (nombre) {
			this.paso('explicar.puntero', { quien: this.ficha(nombre), dir: this.punteros[nombre].v, nodo: this.destino(this.punteros[nombre]) }, { activo: [this.punteros[nombre], `puntero:${nombre}`] });
		}
	}

	describir() {
		const camino = nombre => {
			const vistos = [];
			for (let n = this.destino(this.punteros[nombre]); n && !vistos.includes(n); n = this.destino(n.sig)) {
				vistos.push(n);
			}
			return vistos.map(n => mostrar(n.v)).join(', de ahí a ');
		};
		const frases = NOMBRES.map(p => {
			const enlace = this.punteros[p];
			return enlace.v === NULO ? `${p} es nulo` : this.destino(enlace) ? `${p} lleva a ${camino(p)}` : `${p} guarda ${enlace.v}, que ya no es suya`;
		});
		const perdidos = this.perdidos();
		return `${frases.join('; ')}.${perdidos.length ? ` Nodos perdidos: ${perdidos.map(n => mostrar(n.v)).join(', ')}.` : ''}`;
	}
}

// ---- Un bloque seguido ---------------------------------------------------------

export const ANTES = 2;
export const TIRA = 12;

/** Casillas seguidas reservadas de una vez. Las de alrededor son de otros. */
export class MemoriaEstatica extends Modelo {
	crear({ casillas = 5 } = {}) {
		this.datos = Array(casillas).fill(null);
		this.enlace = { id: this.id('d'), v: this.direccion(0) };
		this.calculo = null;
	}

	direccion(posicion) {
		return BASE + (ANTES + posicion) * BYTES;
	}

	casilla(posicion) {
		return [`m[${ANTES + posicion}]`, `b[${posicion}]`];
	}

	get libres() {
		return this.datos.filter(d => d === null).length;
	}

	anadir({ valor }) {
		const posicion = this.datos.indexOf(null);
		if (posicion < 0) {
			this.paso('anadir.lleno', { casillas: this.datos.length, valor, fuera: this.direccion(this.datos.length) }, { error: [`m[${ANTES + this.datos.length}]`] }, { respuesta: 0 });
			return;
		}
		this.datos[posicion] = this.dato(valor);
		this.contar('accesos');
		this.paso('anadir.entra', { valor: this.datos[posicion], dir: this.direccion(posicion), libres: this.libres }, { nuevo: this.casilla(posicion) });
	}

	guardar({ valor, posicion }) {
		this.calcular(posicion);
		const viejo = this.datos[posicion];
		this.datos[posicion] = this.dato(valor);
		this.contar('accesos');
		this.paso(viejo ? 'guardar.encima' : 'guardar.escribe', {
			valor: this.datos[posicion], dir: this.direccion(posicion), viejo: viejo && { texto: viejo.v }, libres: this.libres
		}, { nuevo: this.casilla(posicion) });
		this.calculo = null;
	}

	leer({ posicion }) {
		this.calcular(posicion);
		const dato = this.datos[posicion];
		this.contar('accesos');
		this.paso(dato ? 'leer.dato' : 'leer.vacia', { dir: this.direccion(posicion), dato }, dato ? { encontrado: this.casilla(posicion) } : { activo: this.casilla(posicion) });
		this.calculo = null;
	}

	/** Del principio del bloque a la dirección de una posición, sin pasar por las demás. */
	calcular(posicion) {
		const base = this.direccion(0);
		this.paso('calcular.base', { base, posicion }, { activo: [this.enlace, 'puntero:bloque'] });
		this.calculo = posicion;
		if (posicion === 0) {
			this.paso('calcular.primera', { base }, { activo: this.casilla(0) });
			return;
		}
		const dir = this.direccion(posicion);
		// Los despistes típicos: olvidar los bytes o contar una casilla de menos.
		const opciones = [...new Set([dir, base + posicion, dir - BYTES])].sort((a, b) => a - b);
		this.paso('calcular.cuenta', { base, posicion, salto: posicion * BYTES, dir }, { activo: this.casilla(posicion) }, { respuesta: { correcta: opciones.indexOf(dir), opciones: opciones.map(mostrar) } });
	}

	vaciar() {
		this.datos.fill(null);
		this.paso('bloque.vaciar', { casillas: this.datos.length });
	}

	explicar() {
		const n = this.datos.length;
		this.paso('bloque.memoria');
		this.paso('bloque.seguidas', { casillas: n, base: this.direccion(0), fin: this.direccion(n - 1) }, { activo: this.datos.map((_, i) => `m[${ANTES + i}]`) });
		this.paso('bloque.recuerda', { base: this.direccion(0) }, { activo: [this.enlace, 'puntero:bloque'] });
		this.paso('bloque.ajenas', { fuera: this.direccion(n) }, { error: [`m[${ANTES + n}]`] });
	}

	describir() {
		return `Bloque de ${this.datos.length} casillas desde la ${this.direccion(0)}: ${this.datos.map(d => (d ? mostrar(d.v) : 'libre')).join(', ')}.`;
	}
}
