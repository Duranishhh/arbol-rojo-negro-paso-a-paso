import { Modelo } from '../../../nucleo/modelo.js';

export const TOTAL = 16;
/** Cuántos grupos hay y cuántos números caben en cada uno. */
export const GRUPO = 4;

const grupoDe = n => Math.floor(n / GRUPO);
const posicionEn = n => n % GRUPO;
export const parejaDe = p => p >> 1;
export const enBinario = (n, cifras) => n.toString(2).padStart(cifras, '0');
const partidoEnDos = n => enBinario(n, 4).replace(/^../, '$& ');
const orden = p => (p % 2 ? 'segunda' : 'primera');

/**
 * Árbol de van Emde Boas para los números del 0 al 15.
 *
 * Es el mismo bloque repetido a tres escalas. El bloque entero (16 números) tiene
 * un mínimo, un máximo, cuatro grupos y un resumen, que dice qué grupos no están
 * vacíos. Cada grupo, y también el resumen, es un bloque de cuatro: mínimo,
 * máximo, dos parejas y un aviso por pareja. Una pareja son dos casillas.
 *
 * El mínimo de un bloque solo está en su campo, nunca en los grupos ni en las
 * parejas. El máximo es un número apuntado aparte; su dato sí está abajo.
 */
export class VanEmdeBoas extends Modelo {
	crear() {
		this.minimo = null;
		this.maximo = null;
		this.resumen = this.bloque('resumen');
		this.grupos = Array.from({ length: GRUPO }, (_, g) => this.bloque(`grupo ${g}`));
		// Los números que se están manejando, partidos en dos. El segundo es la
		// mitad del primero con la que se ha entrado en un bloque de cuatro.
		this.mano = [];
	}

	bloque(nombre) {
		return { id: this.id('b'), nombre, minimo: null, maximo: null, avisos: [false, false], parejas: [[null, null], [null, null]] };
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		const nuevo = this.dato(valor);
		this.contar('bloques');
		if (!this.minimo) {
			this.minimo = nuevo;
			this.maximo = valor;
			this.paso('insertar.primero', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		const baja = this.recibir(nuevo);
		if (baja && this.bajarAlGrupo(baja)) {
			this.mano = [];
			this.paso('insertar.fin', { valor: nuevo }, { encontrado: [`n${valor}`] });
			return;
		}
		this.mano = [];
	}

	/** El bloque entero decide quién baja a los grupos. Devuelve ese dato, o null si ya estaba. */
	recibir(nuevo) {
		const { minimo: antes, maximo } = this;
		if (nuevo.v === antes.v || nuevo.v === maximo) {
			this.paso('insertar.repetido', { valor: nuevo.v }, { encontrado: [nuevo.v === antes.v ? antes : 'max'] });
			return null;
		}
		const datos = { valor: nuevo, min: antes, max: maximo };
		if (nuevo.v < antes.v) {
			this.minimo = nuevo;
			this.coger(antes, 4);
			this.paso('insertar.menor', datos, { nuevo: [nuevo], activo: [antes] }, { respuesta: 1 });
			return antes;
		}
		this.coger(nuevo, 4);
		if (nuevo.v > maximo) {
			this.maximo = nuevo.v;
			this.paso('insertar.mayor', datos, { activo: [nuevo, 'max'] }, { respuesta: 0 });
		}
		else {
			// Si ya está más abajo no se pregunta: al final no se guarda nadie.
			this.paso('insertar.entre', datos, { activo: [nuevo] }, this.valores().includes(nuevo.v) ? {} : { respuesta: 0 });
		}
		return nuevo;
	}

	/** Lleva un dato a su grupo. Devuelve false si resulta que ya estaba. */
	bajarAlGrupo(baja) {
		const [g, p] = this.partir(baja, 'insertar.partir', { baja });
		const grupo = this.grupos[g];
		const dentro = { id: baja.id, v: p };
		this.contar('bloques');
		if (!grupo.minimo) {
			this.estrenar(grupo, dentro);
			this.paso('insertar.grupoVacio', { g, p: dentro }, { nuevo: [dentro], activo: [grupo] }, { respuesta: 0 });
			this.apuntarGrupo(g);
			return true;
		}
		this.coger(dentro, 2);
		this.paso('insertar.grupoOcupado', { g, p: dentro }, { activo: [grupo] }, { respuesta: 1 });
		return this.meter(grupo, dentro, baja.v);
	}

	/** Un grupo ha dejado de estar vacío: su número entra en el resumen. */
	apuntarGrupo(g) {
		const { resumen } = this;
		const dato = this.dato(g);
		this.contar('bloques');
		if (!resumen.minimo) {
			this.estrenar(resumen, dato);
			this.paso('insertar.resumenVacio', { g: dato }, { nuevo: [dato], activo: [resumen] });
			return;
		}
		this.coger(dato, 2);
		this.paso('insertar.apuntar', { g: dato }, { activo: [resumen, dato] });
		this.meter(resumen, dato);
	}

	/** En un bloque vacío no hay que bajar: el dato es su mínimo y su máximo. */
	estrenar(bloque, dato) {
		bloque.minimo = dato;
		bloque.maximo = dato.v;
		this.soltar(dato);
	}

	/** Mete un dato en un bloque de cuatro con alguien dentro. entero: el número completo, por si está repetido. */
	meter(bloque, dato, entero) {
		const { minimo: antes, maximo } = bloque;
		if (dato.v === antes.v || dato.v === maximo) {
			this.paso('insertar.repetido', { valor: entero }, { encontrado: [dato.v === antes.v ? antes : `${bloque.id}.max`], activo: [bloque] });
			return false;
		}
		const datos = { p: dato, min: antes, max: maximo, bloque: bloque.nombre };
		let baja = dato;
		if (dato.v < antes.v) {
			bloque.minimo = dato;
			this.soltar(dato);
			this.coger(antes, 2);
			baja = antes;
			this.paso('dentro.menor', datos, { nuevo: [dato], activo: [bloque, antes] }, { respuesta: 1 });
		}
		else if (dato.v > maximo) {
			bloque.maximo = dato.v;
			this.paso('dentro.mayor', datos, { activo: [bloque, dato, `${bloque.id}.max`] }, { respuesta: 0 });
		}
		else {
			this.paso('dentro.entre', datos, { activo: [bloque, dato] }, contenido(bloque).includes(dato.v) ? {} : { respuesta: 0 });
		}
		return this.guardarEnPareja(bloque, baja, entero);
	}

	guardarEnPareja(bloque, dato, entero) {
		const a = parejaDe(dato.v);
		const pareja = bloque.parejas[a];
		const ocupante = pareja[dato.v % 2];
		this.contar('bloques');
		if (ocupante) {
			this.paso('insertar.repetido', { valor: entero }, { encontrado: [ocupante], activo: [bloque] });
			return false;
		}
		pareja[dato.v % 2] = dato;
		this.soltar(dato);
		this.paso('dentro.casilla', { p: dato, bits: enBinario(dato.v, 2), a, orden: orden(dato.v) }, { nuevo: [dato], activo: [bloque] });
		if (!bloque.avisos[a]) {
			bloque.avisos[a] = true;
			this.paso('dentro.aviso', { a }, { nuevo: [`${bloque.id}.aviso${a}`], activo: [bloque] });
		}
		return true;
	}

	// ---- Siguiente ------------------------------------------------------------

	siguiente({ valor }) {
		this.contar('bloques');
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		const { minimo, maximo } = this;
		if (valor >= maximo) {
			this.paso('sig.ninguno', { valor, max: { texto: maximo, id: 'max' } }, { comparando: ['max'] });
			return;
		}
		if (valor < minimo.v) {
			this.paso('sig.antes', { valor, min: minimo }, { encontrado: [minimo, `n${minimo.v}`] });
			return;
		}
		const [g, p] = this.buscarPor(valor, 'sig.partir', { comparando: ['max'] });
		const grupo = this.grupos[g];
		const datos = { valor, g, p, m: grupo.maximo };
		this.contar('comparaciones');
		if (grupo.minimo && grupo.maximo > p) {
			this.entrar(p);
			this.paso('sig.quedan', datos, { activo: [grupo], comparando: [`${grupo.id}.max`] }, { respuesta: 0 });
			this.terminar('sig.fin', valor, g, this.siguienteEn(grupo, p));
			return;
		}
		this.entrar(g);
		if (grupo.minimo) {
			this.paso('sig.noQuedan', datos, { activo: [this.resumen], comparando: [`${grupo.id}.max`] }, { respuesta: 1 });
		}
		else {
			this.paso('sig.grupoVacio', { valor, g, p }, { activo: [this.resumen], descartado: [grupo] }, { respuesta: 1 });
		}
		// Hay siguiente y no está en este grupo: el resumen conoce uno posterior.
		const h = this.siguienteEn(this.resumen, g);
		const primero = this.grupos[h].minimo;
		this.paso('sig.saltar', { h, m: primero }, { activo: [this.grupos[h]], encontrado: [primero] });
		this.terminar('sig.fin', valor, h, primero.v);
	}

	/** El siguiente de p en un bloque de cuatro, sabiendo que existe. */
	siguienteEn(bloque, p) {
		const { minimo, parejas, nombre } = bloque;
		this.contar('bloques');
		this.contar('comparaciones');
		if (p < minimo.v) {
			return this.hallar('sig.dentroMinimo', { p, bloque: nombre }, bloque, minimo);
		}
		const a = parejaDe(p);
		const vecino = p % 2 === 0 && parejas[a][1];
		this.contar('bloques');
		if (vecino) {
			return this.hallar('sig.vecina', { p, a, bloque: nombre }, bloque, vecino);
		}
		return this.hallar('sig.otraPareja', { p, bloque: nombre }, bloque, parejas[1][0] || parejas[1][1]);
	}

	// ---- Anterior -------------------------------------------------------------

	anterior({ valor }) {
		this.contar('bloques');
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		const { minimo, maximo, resumen } = this;
		if (valor <= minimo.v) {
			this.paso('ant.ninguno', { valor, min: minimo }, { comparando: [minimo] });
			return;
		}
		if (valor > maximo) {
			this.paso('ant.despues', { valor, max: { texto: maximo, id: 'max' } }, { encontrado: ['max', `n${maximo}`] });
			return;
		}
		const [g, p] = this.buscarPor(valor, 'ant.partir', { comparando: [minimo] });
		const grupo = this.grupos[g];
		this.contar('comparaciones');
		if (grupo.minimo && grupo.minimo.v < p) {
			this.entrar(p);
			this.paso('ant.quedan', { valor, g, p, m: grupo.minimo }, { activo: [grupo], comparando: [grupo.minimo] }, { respuesta: 0 });
			this.terminar('ant.fin', valor, g, this.anteriorEn(grupo, p));
			return;
		}
		this.entrar(g);
		if (grupo.minimo) {
			this.paso('ant.noQuedan', { valor, g, p, m: grupo.minimo }, { activo: [resumen], comparando: [grupo.minimo] }, { respuesta: 1 });
		}
		else {
			this.paso('ant.grupoVacio', { valor, g, p }, { activo: [resumen], descartado: [grupo] }, { respuesta: 1 });
		}
		if (!resumen.minimo || resumen.minimo.v >= g) {
			this.contar('bloques');
			this.mano = [];
			this.paso('ant.soloMinimo', { valor, g, min: minimo }, { encontrado: [minimo, `n${minimo.v}`] }, { respuesta: 0 });
			return;
		}
		const h = this.anteriorEn(resumen, g);
		const { id, maximo: ultimo } = this.grupos[h];
		this.paso('ant.saltar', { h, m: { texto: ultimo, id: `${id}.max` } }, { activo: [this.grupos[h]], encontrado: [`${id}.max`] });
		this.terminar('ant.fin', valor, h, ultimo);
	}

	/** El anterior de p en un bloque de cuatro, sabiendo que existe. */
	anteriorEn(bloque, p) {
		const { minimo, maximo, avisos, parejas, nombre } = bloque;
		this.contar('bloques');
		this.contar('comparaciones');
		if (p > maximo) {
			this.paso('ant.dentroMaximo', { p, bloque: nombre, r: { texto: maximo, id: `${bloque.id}.max` } }, { activo: [bloque], encontrado: [`${bloque.id}.max`] });
			return maximo;
		}
		const a = parejaDe(p);
		const vecino = p % 2 === 1 && parejas[a][0];
		this.contar('bloques');
		if (vecino) {
			return this.hallar('ant.vecina', { p, a, bloque: nombre }, bloque, vecino);
		}
		if (a === 1 && avisos[0]) {
			return this.hallar('ant.otraPareja', { p, bloque: nombre }, bloque, parejas[0][1] || parejas[0][0]);
		}
		return this.hallar('ant.dentroSoloMinimo', { p, bloque: nombre }, bloque, minimo);
	}

	// ---- Consultar --------------------------------------------------------------

	consultar({ valor }) {
		this.contar('bloques');
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		const { minimo, maximo } = this;
		if (valor === minimo.v || valor === maximo) {
			const donde = valor === minimo.v ? minimo : 'max';
			this.paso('esta.extremo', { valor, cual: valor === minimo.v ? 'mínimo' : 'máximo' }, { encontrado: [donde, `n${valor}`] });
			return;
		}
		if (minimo.v === maximo) {
			this.paso('esta.unico', { valor, min: minimo }, { comparando: [minimo] });
			return;
		}
		if (valor < minimo.v || valor > maximo) {
			this.paso('esta.fuera', { valor, min: minimo, max: maximo }, { comparando: [minimo, 'max'] });
			return;
		}
		const [g, p] = this.buscarPor(valor, 'esta.partir');
		this.consultarGrupo(this.grupos[g], valor, g, p);
		this.mano = [];
	}

	consultarGrupo(grupo, valor, g, p) {
		this.contar('bloques');
		if (!grupo.minimo) {
			this.paso('esta.grupoVacio', { valor, g }, { descartado: [grupo] });
			return;
		}
		if (p === grupo.minimo.v || p === grupo.maximo) {
			const esMinimo = p === grupo.minimo.v;
			this.paso('esta.dentroExtremo', { valor, g, p, cual: esMinimo ? 'mínimo' : 'máximo' }, { activo: [grupo], encontrado: [esMinimo ? grupo.minimo : `${grupo.id}.max`, `n${valor}`] });
			return;
		}
		const a = parejaDe(p);
		const dato = grupo.parejas[a][p % 2];
		this.contar('bloques');
		this.entrar(p);
		if (dato) {
			this.paso('esta.casilla', { valor, p, a, orden: orden(p) }, { activo: [grupo], encontrado: [dato, `n${valor}`] });
		}
		else {
			this.paso('esta.casillaNo', { valor, p, a, orden: orden(p) }, { activo: [grupo], comparando: [`${grupo.id}.c${p}`] });
		}
	}

	extremos() {
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		this.contar('bloques');
		this.paso('extremos', { min: this.minimo, max: { texto: this.maximo, id: 'max' } }, { encontrado: [this.minimo, 'max'] });
	}

	// ---- Eliminar ---------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.minimo) {
			this.paso('vacio');
			return;
		}
		if (!this.valores().includes(valor)) {
			this.paso('eliminar.noEsta', { valor });
			return;
		}
		this.paso('eliminar.esta', { valor }, { borrar: [`n${valor}`, valor === this.minimo.v ? this.minimo : null] });
		this.contar('bloques');
		if (this.minimo.v === this.maximo) {
			this.minimo = null;
			this.maximo = null;
			this.paso('eliminar.unico', { valor });
			return;
		}
		if (valor === this.minimo.v) {
			// El que sube sigue en el conjunto, así que el máximo no cambia.
			this.sacarDelGrupo(this.subirMinimo(valor), 'eliminar.sobra');
		}
		else {
			this.sacarDelGrupo(valor, 'eliminar.partir');
			if (valor === this.maximo) {
				this.corregirMaximo(valor);
			}
		}
		this.mano = [];
		this.paso('eliminar.fin', { valor });
	}

	/** El menor de los grupos pasa a ser el mínimo de todos. Devuelve su valor: ahora sobra abajo. */
	subirMinimo(valor) {
		const g = this.resumen.minimo.v;
		const primero = this.grupos[g].minimo;
		this.minimo = { ...this.copia(primero), v: g * GRUPO + primero.v };
		this.paso('eliminar.minimo', { valor, nuevo: this.minimo, g, p: primero }, { nuevo: [this.minimo], borrar: [primero] }, { respuesta: 0 });
		return this.minimo.v;
	}

	sacarDelGrupo(sale, clave) {
		const [g, p] = this.buscarPor(sale, clave);
		const grupo = this.grupos[g];
		this.entrar(p);
		this.sacar(grupo, p);
		if (grupo.minimo) {
			this.mano = [];
			this.paso('eliminar.grupoSigue', { g, p }, { activo: [grupo] }, { respuesta: 1 });
			return;
		}
		this.entrar(g);
		this.paso('eliminar.grupoVacio', { g, p }, { activo: [this.resumen], descartado: [grupo] }, { respuesta: 0 });
		this.sacar(this.resumen, g);
	}

	/** Quita p de un bloque de cuatro en el que está. */
	sacar(bloque, p) {
		const { nombre } = bloque;
		this.contar('bloques');
		if (bloque.minimo.v === bloque.maximo) {
			bloque.minimo = null;
			bloque.maximo = null;
			this.paso('fuera.unico', { p, bloque: nombre }, { activo: [bloque] });
			return;
		}
		let sale = p;
		if (p === bloque.minimo.v) {
			const sube = bloque.parejas[bloque.avisos[0] ? 0 : 1].find(Boolean);
			bloque.minimo = this.copia(sube);
			this.entrar(sube.v);
			this.paso('fuera.minimo', { p, bloque: nombre, sube: bloque.minimo }, { activo: [bloque], nuevo: [bloque.minimo], borrar: [sube] });
			sale = sube.v;
		}
		this.vaciarCasilla(bloque, sale);
		// Si quien deja la casilla ha subido a mínimo, sigue en el bloque y el máximo no cambia.
		if (p === bloque.maximo) {
			const ultimo = [...bloque.parejas[0], ...bloque.parejas[1]].filter(Boolean).at(-1) || bloque.minimo;
			bloque.maximo = ultimo.v;
			this.paso('fuera.maximo', { p, bloque: nombre, m: ultimo }, { activo: [bloque, `${bloque.id}.max`] });
		}
	}

	vaciarCasilla(bloque, p) {
		const a = parejaDe(p);
		this.contar('bloques');
		bloque.parejas[a][p % 2] = null;
		this.paso('fuera.casilla', { p, a, orden: orden(p) }, { activo: [bloque, `${bloque.id}.c${p}`] });
		if (!bloque.parejas[a].some(Boolean)) {
			bloque.avisos[a] = false;
			this.paso('fuera.aviso', { a }, { activo: [bloque, `${bloque.id}.aviso${a}`] });
		}
	}

	corregirMaximo(sale) {
		const h = this.resumen.maximo;
		this.mano = [];
		if (h === null) {
			this.maximo = this.minimo.v;
			this.paso('eliminar.maximoMinimo', { sale, max: this.minimo }, { activo: ['max'] });
			return;
		}
		const { id, maximo } = this.grupos[h];
		this.maximo = h * GRUPO + maximo;
		this.paso('eliminar.maximo', { sale, h, m: { texto: maximo, id: `${id}.max` }, max: { texto: this.maximo, id: 'max' } }, { activo: ['max'], comparando: [`${this.resumen.id}.max`, `${id}.max`] });
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- El número que se maneja --------------------------------------------------

	/** Pone un dato a la vista: el número entero (4 cifras) o la mitad con la que se entra en un bloque (2). */
	coger(dato, cifras) {
		const fila = { v: dato.v, dato, cifras, partido: cifras === 2 };
		if (cifras === 4) {
			this.mano = [fila];
			return;
		}
		// Si era una mitad del que estaba a la vista, este se queda como simple texto.
		this.mano = [...this.mano.filter(f => f.cifras === 4).map(f => ({ ...f, dato: null })), fila];
	}

	/** El dato ya tiene sitio en un bloque: deja de estar en la mano. */
	soltar(dato) {
		this.mano = this.mano.map(f => (f.dato?.id === dato.id ? { ...f, dato: null } : f));
	}

	/** Parte en grupo y posición el número que se tiene en la mano. */
	partir(dato, clave, datos, marcas = {}) {
		const [g, p] = [grupoDe(dato.v), posicionEn(dato.v)];
		this.mano[0].partido = true;
		this.contar('divisiones');
		this.paso(clave, { ...datos, bits: partidoEnDos(dato.v), g, p }, { activo: ['mano.0', 'mano.1'], ...marcas });
		return [g, p];
	}

	/** Lo mismo con un número que solo se busca: no es un dato que se vaya a guardar. */
	buscarPor(valor, clave, marcas) {
		this.mano = [{ v: valor, dato: null, cifras: 4, partido: false }];
		return this.partir({ v: valor }, clave, { valor }, marcas);
	}

	/** Se entra en un bloque de cuatro con una de las dos mitades. */
	entrar(v) {
		this.mano = [this.mano[0], { v, dato: null, cifras: 2, partido: true }];
	}

	/** Cuenta que la respuesta, dentro de un bloque de cuatro, es ese dato. */
	hallar(clave, datos, bloque, dato) {
		this.paso(clave, { ...datos, r: dato }, { activo: [bloque], encontrado: [dato] });
		return dato.v;
	}

	/** Junta grupo y posición para dar la respuesta completa. */
	terminar(clave, valor, g, p) {
		const r = g * GRUPO + p;
		this.mano = [];
		this.paso(clave, { valor, g, p, r: { texto: r, id: `n${r}` } }, { encontrado: [`n${r}`] });
	}

	// ---- Lo que hay dentro ----------------------------------------------------------

	/** Los números guardados, de menor a mayor, leídos de los bloques. */
	valores() {
		const deGrupos = this.grupos.flatMap((grupo, g) => contenido(grupo).map(p => g * GRUPO + p));
		return this.minimo ? [...new Set([this.minimo.v, ...deGrupos])].sort((a, b) => a - b) : [];
	}

	describir() {
		const dentro = this.valores();
		return dentro.length === 0 ? 'Conjunto vacío.' : `Números guardados: ${dentro.join(', ')}.`;
	}
}

/** Las posiciones que guarda un bloque de cuatro, sin repetir. */
export function contenido({ minimo, parejas }) {
	const dentro = parejas.flat().filter(Boolean).map(d => d.v);
	return minimo ? [...new Set([minimo.v, ...dentro])].sort((a, b) => a - b) : [];
}
