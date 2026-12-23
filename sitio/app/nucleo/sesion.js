// Una sesión junta un modelo, su dibujo y todo lo que se ha hecho con él.
//
// Es una línea de tiempo: operaciones en orden y, dentro de cada una, pasos. Se
// puede ir a cualquier punto porque cada paso guarda su figura completa. Para
// ahorrar memoria solo se conservan las figuras de las últimas operaciones; las
// demás se vuelven a calcular desde la fotografía del estado anterior.

import { Lapiz } from '../vista/figura.js';
import { resumir } from './textos.js';
import { CONTADORES } from '../textos-comunes.js';

const TRAZAS_EN_MEMORIA = 12;

export class Sesion {
	/**
	 * @param {object} estructura Lo que devuelve definir().
	 * @param {object} [inicio] { variante, parametros, ajustes }
	 */
	constructor(estructura, { variante, parametros = {}, ajustes = {} } = {}) {
		this.estructura = estructura;
		this.oyentes = new Set();
		this.elegidos = { ...ajustes };
		this.empezar(variante, parametros);
	}

	/** Un ajuste hecho por el alumno: se conserva al cambiar de ejemplo. */
	elegir(cambios) {
		Object.assign(this.elegidos, cambios);
		this.ajustar(cambios);
	}

	/** Descarta todo y empieza con una estructura vacía. */
	empezar(variante = this.idVariante, parametros = {}) {
		this.idVariante = variante in this.estructura.variantes ? variante : Object.keys(this.estructura.variantes)[0];
		this.variante = this.estructura.variantes[this.idVariante];
		this.parametros = {};
		for (const [nombre, p] of Object.entries(this.variante.parametros || {})) {
			this.parametros[nombre] = parametros[nombre] ?? p.inicial;
		}
		// Lo que un ejemplo ajustó no se queda puesto; lo que eligió el alumno, sí.
		this.ajustes = { ...this.elegidos };
		for (const [nombre, a] of Object.entries(this.variante.ajustes || {})) {
			this.ajustes[nombre] = this.ajustes[nombre] ?? a.inicial;
		}
		// En una pantalla estrecha, la vista que mejor cabe, si el alumno no eligió otra.
		if (this.ajustes.estrecho && this.variante.vistaMovil && !this.elegidos.vista) {
			this.ajustes.vista = this.variante.vistaMovil;
		}
		this.modelo = new this.variante.modelo();
		this.modelo.parametros = { ...this.parametros };
		this.modelo.crear(this.parametros);
		this.modelo.cuenta = {};
		this.historial = [];
		this.operacion = -1;
		this.paso = 0;
		this.cuadroInicial = this.fotograma(null, {}, {}, {});
		this.avisar();
	}

	// ---- Ejecutar -------------------------------------------------------------

	/**
	 * Hace una operación y se coloca en su primer paso. Si se había retrocedido,
	 * lo que quedaba por delante se descarta, como en cualquier editor. Con
	 * sinEnsenar se queda donde estaba, con la operación lista por delante.
	 */
	ejecutar(nombre, args = {}, { sinEnsenar = false } = {}) {
		this.registrar(nombre, args);
		if (!sinEnsenar) {
			this.operacion = this.historial.length - 1;
			this.paso = 1;
		}
		this.avisar();
	}

	/**
	 * Hace varias operaciones de golpe y se coloca al principio de la que se
	 * quiere enseñar. Las anteriores quedan hechas y las siguientes, en cola.
	 */
	/** admite(operación, argumentos, modelo) descarta las que en ese momento no se pueden hacer. */
	ejecutarVarias(acciones, primera = 0, admite = () => true) {
		let hechas = 0;
		for (const [nombre, args] of acciones) {
			if (!admite(this.variante.operaciones[nombre], args || {}, this.modelo)) {
				continue;
			}
			this.registrar(nombre, args || {});
			this.operacion = this.historial.length - 1;
			this.paso = 1;
			hechas++;
		}
		if (hechas > 0) {
			if (primera >= hechas) {
				this.paso = this.traza.length;
			}
			else {
				this.operacion = this.historial.length - hechas + primera;
				this.paso = 1;
			}
		}
		this.avisar();
	}

	registrar(nombre, args) {
		if (!this.variante.operaciones[nombre]) {
			throw new Error(`Operación desconocida: ${nombre}`);
		}
		const siguiente = this.historial[this.operacion + 1];
		if (siguiente) {
			this.modelo.restaurar(siguiente.antes);
			this.historial.length = this.operacion + 1;
		}
		const entrada = { nombre, args, antes: this.modelo.fotografiar(), traza: null, usada: this.reloj = (this.reloj || 0) + 1 };
		try {
			entrada.traza = this.grabar(entrada);
		}
		catch (error) {
			this.modelo.restaurar(entrada.antes);
			throw error;
		}
		this.historial.push(entrada);
		this.podar();
	}

	/** Ejecuta la operación sobre el modelo y devuelve sus fotogramas. */
	grabar({ nombre, args }) {
		const traza = [];
		this.modelo.cuenta = {};
		this.modelo.grabador = {
			pasos: 0,
			alPaso: (clave, datos, marcas, extra) => traza.push(this.fotograma(clave, datos, marcas, extra))
		};
		try {
			this.modelo[nombre](args);
		}
		finally {
			this.modelo.grabador = null;
		}
		if (traza.length === 0) {
			throw new Error(`La operación ${nombre} no ha contado ningún paso`);
		}
		return traza;
	}

	fotograma(clave, datos, marcas, extra) {
		const estados = this.normalizarMarcas(marcas);
		const lapiz = new Lapiz(estados, '', Boolean(this.ajustes.estrecho));
		const dibujar = this.variante.vistas?.[this.ajustes.vista]?.dibujar || this.variante.dibujar;
		dibujar(lapiz, this.modelo, this.ajustes);
		const resumidos = {};
		for (const [nombre, dato] of Object.entries(datos)) {
			resumidos[nombre] = resumir(dato);
		}
		return {
			clave,
			datos: resumidos,
			respuesta: extra.respuesta,
			figura: lapiz.terminar(),
			cuenta: { ...this.modelo.cuenta },
			reglas: (this.variante.reglas || []).map(regla => {
				const r = regla.revisar(this.modelo);
				return r === true ? { cumple: true } : { cumple: false, culpables: Array.isArray(r) ? r.map(idDe) : [] };
			}),
			descripcion: this.modelo.describir().replace(/(^|[\s(,:])-(?=\d)/g, '$1−')
		};
	}

	normalizarMarcas(marcas) {
		const estados = new Map();
		for (const [estado, lista] of Object.entries(marcas)) {
			for (const cosa of Array.isArray(lista) ? lista : [lista]) {
				if (cosa !== null && cosa !== undefined) {
					estados.set(idDe(cosa), estado);
				}
			}
		}
		return estados;
	}

	/** Olvida las figuras de las operaciones que hace más que no se miran. */
	podar() {
		const conTraza = this.historial.filter(e => e.traza);
		conTraza.sort((a, b) => b.usada - a.usada);
		for (const entrada of conTraza.slice(TRAZAS_EN_MEMORIA)) {
			if (entrada !== this.historial[this.operacion]) {
				entrada.traza = null;
			}
		}
	}

	trazaDe(indice) {
		const entrada = this.historial[indice];
		// Se anota el uso antes de podar, para no olvidar justo la que se pide.
		entrada.usada = this.reloj = (this.reloj || 0) + 1;
		if (!entrada.traza) {
			const ahora = this.modelo.fotografiar();
			this.modelo.restaurar(entrada.antes);
			entrada.traza = this.grabar(entrada);
			this.modelo.restaurar(ahora);
			this.podar();
		}
		return entrada.traza;
	}

	// ---- Dónde estamos --------------------------------------------------------

	get traza() {
		return this.operacion < 0 ? [] : this.trazaDe(this.operacion);
	}

	get entrada() {
		return this.historial[this.operacion] || null;
	}

	get cuadro() {
		return this.operacion < 0 ? this.cuadroInicial : this.traza[this.paso - 1];
	}

	/** El fotograma que se verá al avanzar, o null si no queda nada. */
	get proximo() {
		if (this.operacion >= 0 && this.paso < this.traza.length) {
			return this.traza[this.paso];
		}
		return this.operacion + 1 < this.historial.length ? this.trazaDe(this.operacion + 1)[0] : null;
	}

	get puedeAvanzar() {
		return (this.operacion >= 0 && this.paso < this.traza.length) || this.operacion + 1 < this.historial.length;
	}

	get puedeRetroceder() {
		return this.operacion >= 0;
	}

	/** Las acciones hechas hasta aquí, listas para repetir o compartir. */
	get acciones() {
		return this.historial.slice(0, this.operacion + 1).map(e => [e.nombre, e.args]);
	}

	/** Nombre de cada contador, propio de la estructura o común a todas. */
	get nombresContadores() {
		return clave => this.variante.contadores?.[clave] || CONTADORES[clave] || clave;
	}

	// ---- Moverse --------------------------------------------------------------

	avanzar() {
		if (this.operacion >= 0 && this.paso < this.traza.length) {
			this.paso++;
		}
		else if (this.operacion + 1 < this.historial.length) {
			this.operacion++;
			this.paso = 1;
		}
		else {
			return false;
		}
		this.avisar();
		return true;
	}

	retroceder() {
		if (this.operacion < 0) {
			return false;
		}
		if (this.paso > 1) {
			this.paso--;
		}
		else {
			this.operacion--;
			this.paso = this.operacion < 0 ? 0 : this.traza.length;
		}
		this.avisar();
		return true;
	}

	/** Va a un paso de la operación actual. */
	irA(paso) {
		if (this.operacion >= 0) {
			this.paso = Math.max(1, Math.min(this.traza.length, paso));
			this.avisar();
		}
	}

	irAOperacion(indice, paso = 1) {
		this.operacion = Math.max(-1, Math.min(this.historial.length - 1, indice));
		this.paso = this.operacion < 0 ? 0 : Math.max(1, Math.min(this.traza.length, paso));
		this.avisar();
	}

	irAlFinal() {
		this.irA(Infinity);
	}

	/** Deja la estructura como estaba antes de la operación actual. */
	deshacerOperacion() {
		if (this.operacion >= 0) {
			this.irAOperacion(this.operacion - 1, Infinity);
		}
	}

	/** Cambia cómo se ve (vista, hojas nulas...) sin perder el punto actual. */
	ajustar(cambios) {
		Object.assign(this.ajustes, cambios);
		for (const entrada of this.historial) {
			entrada.traza = null;
		}
		const ahora = this.modelo.fotografiar();
		const inicial = this.historial[0]?.antes;
		if (inicial) {
			this.modelo.restaurar(inicial);
		}
		this.cuadroInicial = this.fotograma(null, {}, {}, {});
		this.modelo.restaurar(ahora);
		this.avisar();
	}

	// ---- Avisos ---------------------------------------------------------------

	alCambiar(oyente) {
		this.oyentes.add(oyente);
		return () => this.oyentes.delete(oyente);
	}

	avisar() {
		for (const oyente of this.oyentes) {
			oyente(this);
		}
	}
}

/** Un nodo, un dato o directamente el id de una casilla o un enlace. */
export function idDe(cosa) {
	return typeof cosa === 'object' ? cosa.id : String(cosa);
}
