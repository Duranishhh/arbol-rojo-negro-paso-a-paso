import { Modelo } from '../../../nucleo/modelo.js';

/** Claves distintas que admite el dibujo. */
export const TOPE = 16;
/** Tramos que se acumulan en el nivel 0 antes de tener que mezclarlos. */
export const TRAMOS_NIVEL_0 = 2;
/** Casillas del filtro por cada clave, y cuántas enciende cada una. */
const BITS_POR_CLAVE = 4;
const BITS_ENCENDIDOS = 2;
/** Claves sin nada especial que se cuentan en un solo paso de la mezcla. */
const SEGUIDAS = 4;

/** Las dos casillas de una clave en un filtro. Son siempre distintas. */
export function casillasDe(clave, tamano) {
	const revuelta = Math.imul(clave + 1, 0x9E3779B1) >>> 0;
	const primera = (revuelta >>> 16) % tamano;
	const segunda = (revuelta & 0xFFFF) % tamano;
	return [primera, segunda === primera ? (segunda + 1) % tamano : segunda];
}

function crearFiltro(claves) {
	const filtro = Array(claves.length * BITS_POR_CLAVE).fill(false);
	claves.forEach(e => casillasDe(e.v, filtro.length).forEach(i => { filtro[i] = true; }));
	return filtro;
}

/**
 * Árbol LSM con compactación por niveles.
 *
 * Se escribe solo en la memoria. Cuando se llena, pasa entera al disco como un
 * tramo: una fila ordenada que ya no se modifica. El nivel 0 acumula tramos; los
 * niveles 1 y 2 tienen uno como mucho. Si falta sitio, se mezcla justo antes de
 * volcar; los sistemas reales lo hacen en segundo plano.
 *
 * Una entrada es { id, v, contenido, turno }: v es la clave y el contenido de una
 * lápida es null. El turno solo sirve para comprobar que lo nuevo tapa a lo viejo.
 */
export class ArbolLSM extends Modelo {
	crear({ capacidad = 3 }) {
		this.capacidad = capacidad;
		this.memoria = [];
		// En cada nivel, los tramos del más nuevo al más viejo: { id, claves, filtro }.
		this.niveles = [[], [], []];
		// Mientras se mezcla: { nuevo, destino, origenes: [{ tramo, i }] }, con i = primera clave pendiente.
		this.mezcla = null;
		// El filtro al que se pregunta: { tramo, casillas }, con el id del tramo.
		this.consulta = null;
		this.turno = 0;
	}

	get limiteNivel1() {
		return this.capacidad * TRAMOS_NIVEL_0;
	}

	// ---- Escribir -------------------------------------------------------------

	poner({ clave, contenido }) {
		if (this.sinSitioPara(clave)) {
			return;
		}
		const previa = this.enMemoria(clave);
		if (previa) {
			const caso = previa.contenido === null ? 'revive' : 'cambia';
			this.reescribir(previa, contenido);
			this.paso(`poner.${caso}`, { clave: previa, contenido }, { activo: [previa] });
			return;
		}
		const viejas = this.versiones(clave);
		const entrada = this.anotar(clave, contenido);
		this.paso(viejas.length > 0 ? 'poner.tapa' : 'poner.entra', { clave: entrada, contenido },
			{ nuevo: [entrada], descartado: viejas.slice(0, 1) }, viejas.length > 0 ? { respuesta: 0 } : {});
		this.volcarSiLlena();
	}

	/** Borrar también es escribir: entra una lápida, sin mirar si la clave existe. */
	borrar({ clave }) {
		if (this.sinSitioPara(clave)) {
			return;
		}
		const previa = this.enMemoria(clave);
		if (previa) {
			const yaEstaba = previa.contenido === null;
			this.reescribir(previa, null);
			this.paso(yaEstaba ? 'borrar.repetida' : 'borrar.cambia', { clave: previa }, { activo: [previa] }, yaEstaba ? {} : { respuesta: 0 });
			return;
		}
		const viejas = this.versiones(clave);
		const viva = viejas.length > 0 && viejas[0].contenido !== null;
		const lapida = this.anotar(clave, null);
		this.paso(viva ? 'borrar.tapa' : 'borrar.ciega', { clave: lapida }, { nuevo: [lapida], descartado: viejas.slice(0, 1) }, viva ? { respuesta: 0 } : {});
		this.volcarSiLlena();
	}

	sinSitioPara(clave) {
		const distintas = new Set(this.lugares().flatMap(t => t.claves.map(e => e.v)));
		if (distintas.has(clave) || distintas.size < TOPE) {
			return false;
		}
		this.paso('lleno', { tope: TOPE });
		return true;
	}

	reescribir(entrada, contenido) {
		entrada.contenido = contenido;
		entrada.turno = ++this.turno;
	}

	/** Pone una entrada nueva en la memoria, en su sitio por orden. */
	anotar(clave, contenido) {
		const entrada = { ...this.dato(clave), contenido, turno: ++this.turno };
		this.memoria.splice(this.memoria.filter(e => e.v < clave).length, 0, entrada);
		return entrada;
	}

	// ---- Volcar ---------------------------------------------------------------

	volcar() {
		if (this.memoria.length === 0) {
			this.paso('volcar.vacia');
			return;
		}
		this.hacerSitioYVolcar();
	}

	volcarSiLlena() {
		if (this.memoria.length < this.capacidad) {
			return;
		}
		this.paso('memoria.llena', { n: this.capacidad }, { error: ['nombre.memoria'] });
		this.hacerSitioYVolcar();
	}

	hacerSitioYVolcar() {
		const lleno = this.niveles[0].length === TRAMOS_NIVEL_0;
		if (lleno) {
			this.paso('nivel0.lleno', { n: TRAMOS_NIVEL_0 }, { error: ['nombre.nivel0'], activo: [...this.niveles[0], ...this.niveles[1]] }, { respuesta: 1 });
			this.mezclar([...this.niveles[0], ...this.niveles[1]], 1);
			this.revisarNivel1();
		}
		const tramo = { id: this.id('t'), claves: this.memoria.splice(0), filtro: null };
		this.niveles[0].unshift(tramo);
		this.contar('escrituras', tramo.claves.length);
		this.paso('volcar.escribe', { n: tramo.claves.length }, { nuevo: [tramo] }, lleno ? {} : { respuesta: 0 });
		tramo.filtro = crearFiltro(tramo.claves);
		this.paso('volcar.filtro', { claves: tramo.claves, n: tramo.claves.length, encendidas: BITS_ENCENDIDOS }, { activo: [tramo] });
	}

	revisarNivel1() {
		const [tramo] = this.niveles[1];
		if (!tramo || tramo.claves.length <= this.limiteNivel1) {
			return;
		}
		this.paso('nivel1.desborda', { n: tramo.claves.length, limite: this.limiteNivel1 }, { error: ['nombre.nivel1', tramo] });
		if (this.niveles[2].length > 0) {
			this.mezclar([tramo, ...this.niveles[2]], 2);
			return;
		}
		this.niveles[2] = this.niveles[1].splice(0);
		this.paso('nivel1.baja', {}, { activo: [tramo] }, { respuesta: 0 });
	}

	// ---- Mezclar --------------------------------------------------------------

	/** Compactación completa: todo lo que hay en el disco acaba en un solo tramo. */
	compactar() {
		const tramos = this.tramos();
		if (tramos.length === 0) {
			this.paso('compactar.nada');
			return;
		}
		if (tramos.length === 1 && this.niveles[2].length === 1) {
			this.paso('compactar.yaEsta', {}, { activo: tramos });
			return;
		}
		this.mezclar(tramos, 2);
	}

	/** Reúne en un tramo nuevo los de origen, que van del más nuevo al más viejo. */
	mezclar(tramos, destino) {
		const nuevo = { id: this.id('t'), claves: [], filtro: null };
		this.mezcla = { nuevo, destino, origenes: tramos.map(tramo => ({ tramo, i: 0 })) };
		this.contar('lecturas', tramos.length);
		this.paso('mezcla.empieza', { n: tramos.length, nivel: destino }, { comparando: this.primeras() });
		while (this.primeras().length > 0) {
			this.avanzarMezcla();
		}
		this.cerrarMezcla();
	}

	/** La primera clave pendiente de cada tramo, del más nuevo al más viejo. */
	primeras() {
		return this.mezcla.origenes.filter(o => o.i < o.tramo.claves.length).map(o => o.tramo.claves[o.i]);
	}

	/** Las versiones de la menor clave pendiente. La primera es la que vale. */
	menores() {
		const primeras = this.primeras();
		const menor = Math.min(...primeras.map(e => e.v));
		return primeras.filter(e => e.v === menor);
	}

	avanzarMezcla() {
		const versiones = this.menores();
		if (versiones[0].contenido === null) {
			this.mezclarLapida(versiones);
		}
		else if (versiones.length > 1) {
			this.mezclarRepetida(versiones);
		}
		else {
			this.mezclarSencillas();
		}
	}

	mezclarSencillas() {
		const antes = this.primeras();
		const empieza = this.mezcla.origenes.every(o => o.i === 0);
		if (antes.length > 1 && empieza) {
			const menor = this.pasar(this.menores());
			const opciones = [...new Set(antes.map(e => e.v))].map(v => ({ texto: v }));
			this.pasoMezcla('mezcla.menor', { clave: menor, ...Object.fromEntries(opciones.map((o, k) => [`c${k}`, o])) }, [menor], [],
				{ respuesta: { correcta: opciones.findIndex(o => o.texto === menor.v), opciones: opciones.map((_, k) => `{c${k}}`) } });
			return;
		}
		const queda1 = antes.length === 1;
		const pasan = [];
		const sencilla = () => {
			const versiones = this.menores();
			return versiones.length === 1 && versiones[0].contenido !== null && (queda1 || (this.primeras().length > 1 && pasan.length < SEGUIDAS));
		};
		while (this.primeras().length > 0 && sencilla()) {
			pasan.push(this.pasar(this.menores()));
		}
		this.pasoMezcla(queda1 ? 'mezcla.resto' : 'mezcla.siguen', { claves: pasan, n: pasan.length }, pasan);
	}

	mezclarRepetida(versiones) {
		const pasa = this.pasar(versiones);
		this.pasoMezcla('mezcla.repetida', { clave: pasa, contenido: pasa.contenido, n: versiones.length, viejas: versiones.length - 1 }, [pasa], versiones.slice(1), { respuesta: 0 });
	}

	/** Una lápida solo se puede tirar si más abajo no queda nada que tapar. */
	mezclarLapida(versiones) {
		const { destino } = this.mezcla;
		const quedaDebajo = this.niveles.slice(destino + 1).some(nivel => nivel.length > 0);
		if (quedaDebajo) {
			const pasa = this.pasar(versiones);
			this.pasoMezcla('mezcla.lapidaPasa', { clave: pasa }, [pasa], versiones.slice(1), { respuesta: 0 });
			return;
		}
		this.saltar(versiones);
		this.pasoMezcla('mezcla.lapidaTira', { clave: versiones[0] }, [], versiones, { respuesta: 1 });
	}

	/** Copia al tramo nuevo la versión que vale y deja atrás todas las de esa clave. */
	pasar(versiones) {
		const [vale] = versiones;
		const copia = { ...this.copia(vale), contenido: vale.contenido, turno: vale.turno };
		this.mezcla.nuevo.claves.push(copia);
		this.contar('escrituras');
		this.saltar(versiones);
		return copia;
	}

	saltar(versiones) {
		this.mezcla.origenes.filter(o => versiones.includes(o.tramo.claves[o.i])).forEach(o => { o.i++; });
	}

	pasoMezcla(clave, datos, nuevas, descartadas = [], extra = {}) {
		this.paso(clave, datos, { nuevo: nuevas, descartado: descartadas, comparando: this.primeras() }, extra);
	}

	/** Los tramos viejos solo se borran cuando el nuevo está completo. */
	cerrarMezcla() {
		const { nuevo, destino, origenes } = this.mezcla;
		const viejos = origenes.map(o => o.tramo);
		this.niveles = this.niveles.map(nivel => nivel.filter(t => !viejos.includes(t)));
		this.mezcla = null;
		if (nuevo.claves.length === 0) {
			this.paso('mezcla.vacia', { n: viejos.length });
			return;
		}
		nuevo.filtro = crearFiltro(nuevo.claves);
		this.niveles[destino] = [nuevo];
		this.paso('mezcla.fin', { n: viejos.length, nivel: destino }, { nuevo: [nuevo] });
	}

	// ---- Buscar ---------------------------------------------------------------

	/** De lo más nuevo a lo más viejo: la primera versión que aparece es la buena. */
	buscar({ clave }) {
		if (this.lugares().every(t => t.claves.length === 0)) {
			this.paso('vacio');
			return;
		}
		const enMemoria = this.enMemoria(clave);
		if (enMemoria) {
			this.paso(enMemoria.contenido === null ? 'buscar.lapidaMemoria' : 'buscar.enMemoria', { clave: enMemoria, contenido: enMemoria.contenido ?? '' }, { encontrado: [enMemoria] });
			return;
		}
		const tramos = this.tramos();
		this.paso(tramos.length > 0 ? 'buscar.noEnMemoria' : 'buscar.sinDisco', { clave }, { activo: ['nombre.memoria'] });
		const encontrada = tramos.some((tramo, k) => this.mirarTramo(clave, tramo, k === tramos.length - 1));
		if (!encontrada && tramos.length > 0) {
			this.paso('buscar.noEsta', { clave, lecturas: this.cuenta.lecturas ?? 0, saltados: tramos.length - (this.cuenta.lecturas ?? 0) });
		}
	}

	/** Pregunta al filtro y, si hace falta, lee el tramo. Devuelve si la búsqueda termina aquí. */
	mirarTramo(clave, tramo, esElUltimo) {
		const donde = this.nombrar(tramo);
		const casillas = casillasDe(clave, tramo.filtro.length);
		const apagadas = casillas.filter(i => !tramo.filtro[i]).length;
		this.consulta = { tramo: tramo.id, casillas };
		this.paso(apagadas > 0 ? 'filtro.no' : 'filtro.si', { clave, donde, apagadas }, { activo: [tramo] });
		this.consulta = null;
		if (apagadas > 0) {
			return false;
		}
		this.contar('lecturas');
		const entrada = tramo.claves.find(e => e.v === clave);
		if (!entrada) {
			this.paso('buscar.falsaAlarma', { clave, donde }, { activo: [tramo] });
			return false;
		}
		const lapida = entrada.contenido === null;
		this.paso(lapida ? 'buscar.lapida' : 'buscar.si', { clave: entrada, contenido: entrada.contenido ?? '', donde, lecturas: this.cuenta.lecturas },
			{ encontrado: [entrada] }, esElUltimo ? {} : { respuesta: 0 });
		return true;
	}

	nombrar(tramo) {
		const nivel = this.niveles.findIndex(n => n.includes(tramo));
		const cual = this.niveles[nivel].length === 1 ? 'tramo' : this.niveles[nivel][0] === tramo ? 'tramo más nuevo' : 'tramo más viejo';
		return `${cual} del nivel ${nivel}`;
	}

	vaciar() {
		this.memoria = [];
		this.niveles = [[], [], []];
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	/** Todos los tramos del disco, del más nuevo al más viejo. */
	tramos() {
		return this.niveles.flat();
	}

	/** Todo sitio donde puede haber claves, en el orden en que se busca. */
	lugares() {
		return [{ id: 'memoria', claves: this.memoria }, ...this.tramos()];
	}

	enMemoria(clave) {
		return this.memoria.find(e => e.v === clave);
	}

	/** Las versiones de una clave, de la más nueva a la más vieja. */
	versiones(clave) {
		return this.lugares().flatMap(t => t.claves.filter(e => e.v === clave));
	}

	/** Las versiones que ya no cuentan porque hay otra más nueva por encima. */
	tapadas() {
		const vistas = new Set();
		return new Set(this.lugares().flatMap(t => t.claves).filter(e => vistas.has(e.v) || !vistas.add(e.v)).map(e => e.id));
	}

	/** Las claves que encontraría una búsqueda, en orden, con su contenido. */
	vigentes() {
		const tapadas = this.tapadas();
		return this.lugares().flatMap(t => t.claves).filter(e => !tapadas.has(e.id) && e.contenido !== null).map(e => [e.v, e.contenido]).sort((a, b) => a[0] - b[0]);
	}

	describir() {
		const contar = claves => claves.map(e => `${e.v} ${e.contenido === null ? 'con lápida' : `con ${e.contenido}`}`).join(', ') || 'vacía';
		const disco = this.niveles.flatMap((nivel, k) => nivel.map(t => `Nivel ${k}: ${contar(t.claves)}.`));
		return [`Árbol LSM. Memoria: ${contar(this.memoria)}.`, ...(disco.length ? disco : ['Disco vacío.'])].join(' ');
	}
}
