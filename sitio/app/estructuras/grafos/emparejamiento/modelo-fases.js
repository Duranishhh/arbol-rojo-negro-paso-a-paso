import { Emparejamiento, escribirCamino, enumerar } from './modelo.js';

/**
 * Hopcroft y Karp: todas las personas libres buscan a la vez. Cada fase mide a qué
 * distancia queda la tarea libre más cercana y usa varios caminos de esa longitud.
 */
export class PorFases extends Emparejamiento {
	limpiar() {
		super.limpiar();
		this.fase = 0;
		// Capas de la búsqueda: personas, tareas, personas, tareas...
		this.capas = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	emparejar() {
		this.limpiar();
		this.contarPaso('inicio', {});
		while (this.siguiente()) {
			// Cada vuelta es una fase entera.
		}
		this.capas = [];
		this.terminar();
	}

	/** Una sola fase, a partir de las parejas que ya haya. */
	unaFase() {
		if (!this.siguiente()) {
			this.capas = [];
			this.terminar();
		}
	}

	// ---- Una fase ---------------------------------------------------------------

	siguiente() {
		this.olvidarBusqueda();
		this.capas = [];
		const libres = this.libres();
		if (libres.length === 0) {
			return false;
		}
		this.fase++;
		this.contar('busquedas');
		if (this.cuantas() === 0) {
			return this.primeraFase();
		}
		this.capas = [libres];
		this.contarPaso('capas.inicio', { fase: this.fase, libres: enumerar(libres), cuantas: libres.length }, { activo: libres });
		if (!this.abrirCapas()) {
			return false;
		}
		this.usarCaminos();
		return true;
	}

	/** Con todos libres, los caminos más cortos son de una sola arista. */
	primeraFase() {
		for (const p of this.personas()) {
			const sabe = this.tareasDe(p);
			const libre = sabe.find(t => !this.pareja[t]);
			this.contar('aristas', libre ? sabe.indexOf(libre) + 1 : sabe.length);
			if (libre) {
				this.casar(p, libre);
				this.contar('caminos');
			}
		}
		const formadas = this.personas().filter(p => this.pareja[p]);
		if (formadas.length === 0) {
			return false;
		}
		this.contarPaso('fase.directa', { parejas: enumerar(formadas.map(p => escribirCamino([p, this.pareja[p]]))) }, { activo: formadas.flatMap(p => [p, this.pareja[p]]) });
		return true;
	}

	/** Abre capas hasta que en una aparece una tarea libre. Devuelve si la hay. */
	abrirCapas() {
		for (;;) {
			const personas = this.capas.at(-1);
			const miradas = personas.flatMap(p => this.tareasDe(p));
			this.contar('aristas', miradas.length);
			const nuevas = [...new Set(miradas)].filter(t => !this.capas.flat().includes(t)).sort();
			if (nuevas.length === 0) {
				this.contarPaso('capas.nada', { personas: enumerar(personas) }, { activo: personas });
				return false;
			}
			this.capas.push(nuevas);
			const datos = { personas: enumerar(personas), nuevas: enumerar(nuevas), cuantasNuevas: nuevas.length };
			const libres = nuevas.filter(t => !this.pareja[t]);
			if (libres.length > 0) {
				this.contarPaso('capas.llega', { ...datos, libres: enumerar(libres), cuantasLibres: libres.length, largo: this.capas.length - 1 }, { activo: nuevas, encontrado: libres }, { respuesta: 0 });
				return true;
			}
			const duenas = nuevas.map(t => this.pareja[t]);
			this.capas.push(duenas);
			this.contarPaso('capas.siguen', { ...datos, duenas: enumerar(duenas) }, { activo: [...nuevas, ...duenas] }, { respuesta: 1 });
		}
	}

	/** Desde cada persona libre, un camino capa a capa que no pise a los anteriores. */
	usarCaminos() {
		const usados = new Set();
		let cuantos = 0;
		for (const persona of this.capas[0]) {
			const camino = this.bajar(persona, 0, usados);
			if (camino) {
				cuantos++;
				this.camino = camino;
				this.volteado = false;
				this.contarPaso(cuantos === 1 ? 'fase.camino' : 'fase.otroCamino', { camino: escribirCamino(camino) });
				this.voltear();
			}
		}
		this.olvidarBusqueda();
		if (this.libres().length > 0) {
			this.contarPaso('fase.fin', { cuantos, largo: this.capas.length - 1 });
		}
	}

	/** Lo que se pisa una vez, con éxito o sin él, no se vuelve a usar en la fase. */
	bajar(persona, capa, usados) {
		usados.add(persona);
		const ultima = capa + 1 === this.capas.length - 1;
		for (const tarea of this.tareasDe(persona)) {
			this.contar('aristas');
			if (!this.capas[capa + 1].includes(tarea) || usados.has(tarea) || (ultima && this.pareja[tarea])) {
				continue;
			}
			usados.add(tarea);
			const resto = ultima ? [] : this.bajar(this.pareja[tarea], capa + 2, usados);
			if (resto) {
				return [persona, tarea, ...resto];
			}
		}
		return null;
	}
}
