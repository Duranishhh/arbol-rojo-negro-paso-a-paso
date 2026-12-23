import { Modelo } from '../../../nucleo/modelo.js';

/** El hash tiene 10 cifras binarias: las 3 primeras eligen grupo y las 7 últimas son la huella. */
const HASHES = 1024;
const HUELLAS = 128;
/** Impar, para que dos claves menores que 1024 nunca den el mismo hash. */
const MEZCLA = 633;
/** La tabla no crece más allá de lo que cabe en el dibujo. */
const MAX_CASILLAS = 32;

export const LAPIDA = 'lapida';
export const hashDe = clave => (clave * MEZCLA) % HASHES;
export const huellaDe = clave => hashDe(clave) % HUELLAS;
export const altaDe = clave => Math.floor(hashDe(clave) / HUELLAS);

/**
 * Tabla hash repartida en grupos de casillas. Cada casilla tiene encima una marca:
 * null (vacía), LAPIDA o la huella de la clave que guarda. Se comparan de golpe
 * todas las marcas de un grupo y solo se miran las claves cuya huella coincide.
 */
export class TablaSwiss extends Modelo {
	crear({ porGrupo = 4, grupos = 4 } = {}) {
		this.porGrupo = porGrupo;
		this.estrenar(grupos);
		// La clave en curso, los grupos que lleva mirados y las casillas que coinciden.
		this.viaje = null;
		// Colas a la vista: las que cambian de tabla y las que aún no han llegado.
		this.mudanza = [];
		this.pendientes = [];
	}

	estrenar(grupos) {
		this.grupos = grupos;
		this.marcas = Array(grupos * this.porGrupo).fill(null);
		this.casillas = Array(grupos * this.porGrupo).fill(null);
	}

	get m() {
		return this.casillas.length;
	}

	get claves() {
		return this.casillas.filter(Boolean);
	}

	get lapidas() {
		return this.marcas.filter(marca => marca === LAPIDA).length;
	}

	/** Las lápidas también cuentan: alargan las búsquedas igual que las claves. */
	get usadas() {
		return this.claves.length + this.lapidas;
	}

	/** Siete de cada ocho. Así siempre queda una vacía y toda búsqueda termina. */
	get tope() {
		return Math.floor(this.m * 7 / 8);
	}

	// ---- Grupos ---------------------------------------------------------------

	naturalDe(clave) {
		return altaDe(clave) % this.grupos;
	}

	casillasDe(grupo) {
		return Array.from({ length: this.porGrupo }, (_, k) => grupo * this.porGrupo + k);
	}

	/** Primera casilla del grupo con esa marca, o -1. */
	primeraCon(grupo, marca) {
		return this.casillasDe(grupo).find(i => this.marcas[i] === marca) ?? -1;
	}

	/** Orden en que una clave visita los grupos: avanza 1, luego 2, luego 3… */
	ordenDe(clave) {
		const orden = [this.naturalDe(clave)];
		for (let t = 1; t < this.grupos; t++) {
			orden.push((orden.at(-1) + t) % this.grupos);
		}
		return orden;
	}

	/** Recorrido completo de una clave, sin contarlo: hasta encontrarla o dar con una vacía. */
	recorrer(clave) {
		const grupos = [];
		let lapida = null;
		for (const grupo of this.ordenDe(clave)) {
			grupos.push(grupo);
			const i = this.casillasDe(grupo).find(c => this.casillas[c]?.v === clave);
			if (i !== undefined) {
				return { grupos, i, lapida };
			}
			const borrada = this.primeraCon(grupo, LAPIDA);
			lapida ??= borrada < 0 ? null : borrada;
			if (this.primeraCon(grupo, null) >= 0) {
				break;
			}
		}
		return { grupos, i: null, lapida };
	}

	// ---- Buscar un grupo tras otro --------------------------------------------

	partir(dato) {
		const clave = dato.v;
		this.viaje = { dato, clave, hash: hashDe(clave), alta: altaDe(clave), huella: huellaDe(clave), natural: null, grupos: [], coinciden: null, lapida: null, comparadas: 0 };
		this.contar('calculos');
	}

	get datosViaje() {
		const { dato, hash, alta, huella, natural, comparadas } = this.viaje;
		return { clave: dato, hash, alta, huella, natural, comparadas, g: this.viaje.grupos.at(-1), total: this.grupos, porGrupo: this.porGrupo };
	}

	/** Sigue a la clave. Devuelve su casilla o, si no está, null con el viaje parado donde acabó. */
	localizar(clave, entra) {
		this.partir(this.dato(clave));
		this.paso('hash', this.datosViaje, { activo: ['alta', 'huella'] });
		const orden = this.ordenDe(clave);
		this.viaje.natural = orden[0];
		this.viaje.grupos.push(orden[0]);
		this.paso('grupo', this.datosViaje, { activo: ['natural'] }, { respuesta: this.opcionesDeGrupo(orden[0]) });
		for (let t = 1; ; t++) {
			const i = this.mirarGrupo();
			if (i !== null) {
				return i;
			}
			const grupo = this.viaje.grupos.at(-1);
			if (this.primeraCon(grupo, null) >= 0) {
				return null;
			}
			const apuntada = entra && this.apuntarLapida(grupo);
			this.viaje.grupos.push(orden[t]);
			this.viaje.coinciden = null;
			this.paso('sigue', { ...this.datosViaje, antes: grupo, g: orden[t], t }, {}, apuntada ? {} : { respuesta: 0 });
		}
	}

	opcionesDeGrupo(bueno) {
		const { alta, huella } = this.viaje;
		const posibles = [bueno, alta, huella % this.grupos, (bueno + 1) % this.grupos, (bueno + 2) % this.grupos].filter(g => g < this.grupos);
		const elegidos = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidos.indexOf(bueno), opciones: elegidos.map(g => `Al grupo ${g}`) };
	}

	/** Compara todas las marcas a la vez y después, una a una, las claves que coinciden. */
	mirarGrupo() {
		const { viaje } = this;
		viaje.coinciden = this.casillasDe(viaje.grupos.at(-1)).filter(i => this.marcas[i] === viaje.huella);
		const { coinciden } = viaje;
		this.contar('sondeos');
		const texto = coinciden.length === 0 ? 'comparar.ninguna' : 'comparar.hay';
		this.paso(texto, { ...this.datosViaje, n: coinciden.length, cuales: coinciden }, { comparando: coinciden.map(i => `c[${i}]`) });
		for (const i of coinciden) {
			viaje.comparadas++;
			this.contar('comparaciones');
			if (this.casillas[i].v === viaje.clave) {
				return i;
			}
			this.paso('candidata.otra', { ...this.datosViaje, i, otra: this.casillas[i] }, { descartado: [this.casillas[i]] });
		}
		return null;
	}

	/** Recuerda la primera lápida del camino. Dice si lo ha contado: ese paso ya avisa de que hay que seguir. */
	apuntarLapida(grupo) {
		const i = this.primeraCon(grupo, LAPIDA);
		if (i < 0 || this.viaje.lapida !== null) {
			return false;
		}
		this.viaje.lapida = i;
		this.paso('insertar.apunta', { ...this.datosViaje, i }, { activo: [`c[${i}]`] });
		return true;
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ clave }) {
		const i = this.localizar(clave, true);
		if (i !== null) {
			this.paso('insertar.repetida', { clave: this.casillas[i], i }, { encontrado: [this.casillas[i]] });
		}
		else {
			this.paso('insertar.noEsta', this.datosViaje, {}, { respuesta: 1 });
			this.entrar();
		}
		this.terminar();
	}

	entrar() {
		const { dato, lapida } = this.viaje;
		this.viaje.coinciden = null;
		if (lapida !== null) {
			this.guardar(lapida, dato);
			this.paso('insertar.reutiliza', { ...this.datosViaje, i: lapida }, { nuevo: [dato, `c[${lapida}]`] });
			return;
		}
		if (this.usadas >= this.tope) {
			if (!this.hacerSitio()) {
				return;
			}
			this.reencaminar();
			this.paso('crecer.vuelve', this.datosViaje, { activo: ['natural'] });
		}
		const i = this.primeraCon(this.viaje.grupos.at(-1), null);
		this.guardar(i, dato);
		this.paso('insertar.entra', { ...this.datosViaje, i }, { nuevo: [dato, `c[${i}]`] });
	}

	guardar(i, dato) {
		this.casillas[i] = dato;
		this.marcas[i] = huellaDe(dato.v);
	}

	/** Rehace el camino de la clave en curso con los grupos que hay ahora. */
	reencaminar() {
		const { grupos } = this.recorrer(this.viaje.clave);
		Object.assign(this.viaje, { natural: grupos[0], grupos, coinciden: null, lapida: null });
	}

	// ---- Crecer o limpiar -----------------------------------------------------

	/** Con la tabla en el tope, la rehace: del mismo tamaño si sobran lápidas, o del doble. */
	hacerSitio() {
		const { usadas, lapidas, m, claves } = this;
		const enElMaximo = m >= MAX_CASILLAS;
		const limpiar = lapidas > 0 && (enElMaximo || claves.length * 32 <= m * 25);
		if (enElMaximo && !limpiar) {
			this.paso('crecer.maximo', { ...this.datosViaje, m, usadas }, { descartado: [this.viaje.dato] });
			return false;
		}
		const viejos = Array.from({ length: this.grupos }, (_, g) => this.casillasDe(g).map(i => this.casillas[i]).filter(Boolean));
		this.estrenar(limpiar ? this.grupos : this.grupos * 2);
		this.mudanza = [...claves];
		Object.assign(this.viaje, { natural: null, grupos: [], coinciden: null });
		this.paso(limpiar ? 'limpiar.saca' : 'crecer.saca', { clave: this.viaje.dato, usadas, lapidas, m, cuantas: claves.length, total: this.grupos });
		viejos.forEach((datos, g) => this.mudar(datos, g));
		this.mudanza = [];
		return true;
	}

	mudar(datos, g) {
		if (datos.length === 0) {
			return;
		}
		for (const dato of datos) {
			this.guardar(this.primeraCon(this.recorrer(dato.v).grupos.at(-1), null), dato);
			this.mudanza[this.mudanza.indexOf(dato)] = null;
			this.contar('calculos');
			this.contar('movimientos');
		}
		this.paso('mudar', { g, claves: datos, n: datos.length }, { nuevo: datos });
	}

	// ---- Insertar varias ------------------------------------------------------

	cargar({ claves }) {
		const datos = claves.map(v => this.dato(v));
		this.pendientes = [...datos];
		this.paso('cargar.inicio', { n: datos.length });
		datos.forEach((dato, k) => {
			this.pendientes[k] = null;
			this.partir(dato);
			this.colocar(dato);
		});
		this.terminar();
		this.pendientes = [];
		this.paso('cargar.fin', { n: datos.length, usadas: this.usadas, m: this.m, tope: this.tope });
	}

	/** Mete una clave en un solo paso, salvo que antes haya que hacer sitio. */
	colocar(dato) {
		const { grupos, i, lapida } = this.recorrer(dato.v);
		this.contar('sondeos', grupos.length);
		this.contarMiradas(grupos, i);
		Object.assign(this.viaje, { natural: grupos[0], grupos });
		if (i !== null) {
			this.paso('cargar.repetida', { clave: this.casillas[i], i }, { encontrado: [this.casillas[i]] });
			return;
		}
		if (lapida === null && this.usadas >= this.tope) {
			if (!this.hacerSitio()) {
				return;
			}
			this.reencaminar();
		}
		const destino = lapida ?? this.primeraCon(this.viaje.grupos.at(-1), null);
		const como = lapida !== null ? 'cargar.lapida' : this.viaje.grupos.length > 1 ? 'cargar.sigue' : 'cargar.entra';
		this.guardar(destino, dato);
		this.paso(como, { ...this.datosViaje, i: destino }, { nuevo: [dato, `c[${destino}]`] });
	}

	/** Cuenta las claves que hay que mirar en esos grupos hasta llegar a la casilla dada, si la hay. */
	contarMiradas(grupos, hasta) {
		for (const i of grupos.flatMap(g => this.casillasDe(g))) {
			if (this.marcas[i] === this.viaje.huella) {
				this.contar('comparaciones');
			}
			if (i === hasta) {
				return;
			}
		}
	}

	// ---- Buscar y eliminar ----------------------------------------------------

	buscar({ clave }) {
		const i = this.localizar(clave);
		if (i === null) {
			this.contarAusente();
		}
		else {
			this.paso('buscar.si', { ...this.datosViaje, clave: this.casillas[i], i }, { encontrado: [this.casillas[i]] });
		}
		this.terminar();
	}

	contarAusente() {
		this.paso('buscar.no', this.datosViaje, {}, { respuesta: 1 });
	}

	eliminar({ clave }) {
		const i = this.localizar(clave);
		if (i === null) {
			this.contarAusente();
		}
		else {
			this.paso('eliminar.esta', { clave: this.casillas[i], i }, { borrar: [this.casillas[i]] });
			this.quitar(i);
		}
		this.terminar();
	}

	/** Un grupo que conserva una vacía nunca ha estado lleno: nadie pasó de largo por él. */
	quitar(i) {
		const g = this.viaje.grupos.at(-1);
		const clave = { texto: this.casillas[i].v };
		const conVacias = this.primeraCon(g, null) >= 0;
		this.casillas[i] = null;
		this.marcas[i] = conVacias ? null : LAPIDA;
		this.viaje.coinciden = null;
		const otra = this.claves.find(d => this.recorrer(d.v).grupos.slice(0, -1).includes(g));
		const texto = conVacias ? 'eliminar.vacia' : otra ? 'eliminar.lapida' : 'eliminar.lapidaSola';
		this.paso(texto, { clave, i, g, otra }, { activo: [`c[${i}]`], comparando: otra ? [otra] : [] }, { respuesta: conVacias ? 0 : 1 });
	}

	vaciar() {
		this.estrenar(this.grupos);
		this.paso('vaciar');
	}

	terminar() {
		this.viaje = null;
	}

	describir() {
		const cabecera = `Tabla de ${this.grupos} grupos de ${this.porGrupo} casillas`;
		if (this.usadas === 0) {
			return `${cabecera}, todas vacías.`;
		}
		const usadas = this.marcas.flatMap((marca, i) => (marca === null ? [] : [`${i}: ${marca === LAPIDA ? 'lápida' : `${this.casillas[i].v} con huella ${marca}`}`]));
		return `${cabecera}. Claves: ${this.claves.length}. Lápidas: ${this.lapidas}. ${usadas.join(', ')}.`;
	}
}
