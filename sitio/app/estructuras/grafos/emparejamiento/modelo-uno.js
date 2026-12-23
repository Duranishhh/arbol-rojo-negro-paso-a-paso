import { Emparejamiento, escribirCamino, enumerar } from './modelo.js';

/** Kuhn: las personas de una en una, y cada una mueve a quien haga falta para caber. */
export class UnoAUno extends Emparejamiento {
	olvidarBusqueda() {
		super.olvidarBusqueda();
		// Tareas ya miradas en esta búsqueda, y personas que no han podido cambiar.
		this.vistas = [];
		this.atascados = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	emparejar() {
		this.limpiar();
		this.contarPaso('inicio', {});
		this.personas().forEach(p => this.buscarSitio(p));
		this.terminar();
	}

	/** Busca sitio a una sola persona, dejando a las demás como estén. */
	colocar({ persona }) {
		this.olvidarBusqueda();
		const quien = this.vertice(persona);
		if (!quien) {
			this.paso('grafo.noEsta', { vertice: persona });
			return;
		}
		if (this.pareja[persona]) {
			this.contarPaso('yaColocada', { p: quien, t: this.vertice(this.pareja[persona]) }, { activo: [quien] });
			return;
		}
		this.buscarSitio(persona);
	}

	/** Cada cual coge la primera tarea que vea libre, y nadie se mueve después. */
	sinRecolocar() {
		this.limpiar();
		this.contarPaso('voraz.inicio', {});
		for (const p of this.personas()) {
			const sabe = this.tareasDe(p);
			const libre = sabe.find(t => !this.pareja[t]);
			this.contar('aristas', libre ? sabe.indexOf(libre) + 1 : sabe.length);
			if (libre) {
				this.casar(p, libre);
				this.contarPaso('voraz.coge', { p: this.vertice(p), t: this.vertice(libre) }, { activo: [p, libre] });
			}
			else {
				this.contarPaso(sabe.length > 0 ? 'voraz.nada' : 'sinOpciones', { p: this.vertice(p), cuales: enumerar(sabe), cuantas: sabe.length }, { activo: [p], comparando: sabe });
			}
		}
		this.contarSiFalta();
	}

	contarSiFalta() {
		const cuantas = this.cuantas();
		if (cuantas === 0) {
			this.contarPaso('fin.nada', {});
			return;
		}
		const maximo = this.maximo();
		// Si todos tienen tarea, la respuesta se ve en el dibujo y no hay nada que preguntar.
		const extra = this.libres().length > 0 ? { respuesta: cuantas < maximo ? 0 : 1 } : {};
		this.contarPaso(cuantas < maximo ? 'voraz.corto' : 'voraz.justo', { cuantas, maximo }, {}, extra);
	}

	/** A cuántas parejas se podría llegar desde aquí, sin tocar las de ahora. */
	maximo() {
		const copia = new UnoAUno();
		copia.restaurar(this.fotografiar());
		copia.personas().filter(p => !copia.pareja[p]).forEach(p => copia.buscarSitio(p));
		return copia.cuantas();
	}

	// ---- Buscar sitio a una persona ------------------------------------------------

	buscarSitio(persona) {
		// Las marcas son de cada búsqueda: lo que no le valió a uno puede valerle a otro.
		this.olvidarBusqueda();
		this.camino = [persona];
		this.contar('busquedas');
		const p = this.vertice(persona);
		const sabe = this.tareasDe(persona);
		if (sabe.length === 0) {
			this.contarPaso('sinOpciones', { p });
			return;
		}
		if (!this.pareja[sabe[0]]) {
			this.contar('aristas');
			this.quedarse(persona, sabe[0], 'coge');
			return;
		}
		this.contarPaso('turno', { p, cuales: enumerar(sabe), cuantas: sabe.length });
		if (this.probar(persona)) {
			this.acomodar();
		}
		else {
			this.camino = [];
			this.contarPaso('falla', { p, quienes: enumerar([persona, ...this.atascados]), cuales: enumerar(this.vistas), cuantas: this.vistas.length }, { activo: [p], comparando: [...this.atascados, ...this.vistas] });
		}
		this.vistas = [];
		this.atascados = [];
	}

	/** Devuelve si la persona puede quedarse con alguna tarea, moviendo a otras si hace falta. */
	probar(persona) {
		for (const tarea of this.tareasDe(persona)) {
			this.contar('aristas');
			if (this.vistas.includes(tarea)) {
				continue;
			}
			this.vistas.push(tarea);
			this.camino.push(tarea);
			const duena = this.pareja[tarea];
			if (!duena) {
				return true;
			}
			this.camino.push(duena);
			this.contarPaso('ocupada', { p: this.vertice(persona), t: this.vertice(tarea), otra: this.vertice(duena) });
			if (this.probar(duena)) {
				return true;
			}
			this.camino.splice(-2);
			this.atascados.push(duena);
			const resto = this.tareasDe(duena).filter(t => t !== tarea);
			this.contarPaso(resto.length > 0 ? 'noPuede' : 'noSabeMas', { p: this.vertice(persona), t: this.vertice(tarea), otra: this.vertice(duena), resto: enumerar(resto), cuantas: resto.length },
				{ descartado: [...this.atascados, ...this.vistas].filter(v => !this.camino.includes(v)) });
		}
		return false;
	}

	/** Si la tarea estaba libre basta con cogerla. Si no, hay que darle la vuelta al camino. */
	acomodar() {
		if (this.camino.length === 2) {
			this.quedarse(...this.camino, 'directa');
			return;
		}
		const [ultima, libre] = this.camino.slice(-2);
		this.contarPaso('libre', { otra: this.vertice(ultima), t: this.vertice(libre), camino: escribirCamino(this.camino) });
		this.voltear();
	}

	quedarse(persona, tarea, clave) {
		this.casar(persona, tarea);
		this.camino = [persona, tarea];
		this.volteado = true;
		const sabe = this.tareasDe(persona);
		this.contarPaso(clave, { p: this.vertice(persona), t: this.vertice(tarea), cuales: enumerar(sabe), cuantas: sabe.length });
	}
}
