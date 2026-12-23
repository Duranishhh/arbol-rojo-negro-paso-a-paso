import { Tareas, ficha } from './modelo.js';

/** Cómo se elige entre varias disponibles, dicho en la frase. */
const CRITERIOS = { cola: 'la primera en llegar', pila: 'la última en llegar', letra: 'la primera por orden alfabético' };

/**
 * Kahn: se coloca una tarea que ya no espera a nadie, se descuenta a las que la
 * esperaban y se repite. Los puestos se dan del primero al último.
 */
export class Kahn extends Tareas {
	crear({ ejemplo, turno = 'cola' } = {}) {
		super.crear({ ejemplo });
		this.turno = turno;
	}

	limpiar() {
		super.limpiar();
		// A cuántas espera cada tarea que aún no tiene puesto.
		this.faltan = {};
		// Las que ya no esperan a nadie. La primera es la siguiente en salir.
		this.disponibles = [];
		// Las flechas que ya se han descontado.
		this.gastadas = [];
	}

	ordenar() {
		if (!this.preparar()) {
			return;
		}
		this.contarEsperas();
		this.abrirDisponibles();
		while (this.disponibles.length > 0) {
			const v = this.colocarSiguiente();
			this.vecinos(v.id).forEach(n => this.descontar(v, n.vertice, n.arista));
		}
		if (this.pendientes().length > 0) {
			this.explicarAtasco();
			return;
		}
		this.ponerEnFila();
	}

	// ---- Las partes del algoritmo ---------------------------------------------

	contarEsperas() {
		this.vertices.forEach(v => { this.faltan[v.id] = 0; });
		this.aristas.forEach(e => { this.faltan[e.a]++; });
		this.contar('aristas', this.aristas.length);
		this.contarPaso('cuenta');
	}

	abrirDisponibles() {
		const libres = this.vertices.filter(v => this.faltan[v.id] === 0);
		libres.forEach(v => this.ponerDisponible(v.id));
		if (libres.length > 0) {
			this.contarPaso(libres.length === 1 ? 'disponibles.una' : 'disponibles', { libres, v: libres[0] }, { nuevo: libres.flatMap(v => [v, ficha(v.id)]) });
		}
	}

	ponerDisponible(id) {
		const i = { cola: this.disponibles.length, pila: 0, letra: this.disponibles.filter(v => v < id).length }[this.turno];
		this.disponibles.splice(i, 0, id);
	}

	colocarSiguiente() {
		const habia = this.disponibles.length;
		const v = this.vertice(this.disponibles.shift());
		const hueco = this.puestos.indexOf(null);
		this.puestos[hueco] = v.id;
		this.contarPaso(habia > 1 ? 'coloca' : 'coloca.sola', { v, criterio: CRITERIOS[this.turno], puesto: hueco + 1 }, { activo: [v, ficha(v.id)] });
		return v;
	}

	descontar(v, w, arista) {
		this.faltan[w.id]--;
		this.contar('aristas');
		const quedan = this.faltan[w.id];
		if (quedan === 0) {
			this.ponerDisponible(w.id);
			this.contarPaso('baja.cero', { v, w }, { activo: [v, arista], nuevo: [w, ficha(w.id)] }, { respuesta: 0 });
		}
		else {
			const otras = this.esperaA(w.id).filter(x => !this.tienePuesto(x.id));
			this.contarPaso('baja.sigue', { v, w, quedan, otras }, { activo: [v, arista], comparando: [w] }, { respuesta: 1 });
		}
		this.gastadas.push(arista.id);
	}

	explicarAtasco() {
		const faltan = this.pendientes();
		if (faltan.length === this.vertices.length) {
			this.contarPaso('atasco.inicio', {}, { comparando: faltan });
		}
		else {
			this.contarPaso('atasco', { faltan }, { comparando: faltan }, { respuesta: 1 });
		}
		this.explicarCiclo(this.buscarCiclo());
	}

	/**
	 * A cada tarea sin puesto le llega una flecha de otra que tampoco lo tiene. Yendo
	 * siempre hacia atrás se acaba repitiendo alguna: ahí está el ciclo.
	 */
	buscarCiclo() {
		const atrasDe = id => this.esperaA(id).find(v => !this.tienePuesto(v.id)).id;
		const camino = [this.pendientes()[0].id];
		while (!camino.includes(atrasDe(camino[0]))) {
			camino.unshift(atrasDe(camino[0]));
		}
		const ciclo = camino.slice(0, camino.indexOf(atrasDe(camino[0])) + 1);
		// Se cuenta desde la primera por orden alfabético.
		const i = ciclo.indexOf([...ciclo].sort()[0]);
		return [...ciclo.slice(i), ...ciclo.slice(0, i)];
	}

	// ---- Lo que se señala -----------------------------------------------------

	marcas() {
		return { frontera: this.disponibles, descartado: this.gastadas };
	}

	describirEspera() {
		const esperan = this.pendientes().filter(v => this.faltan[v.id] > 0).map(v => `${v.id} espera a ${this.faltan[v.id]}`);
		return `Disponibles: ${this.disponibles.join(', ') || 'ninguna'}. ${esperan.length ? `${esperan.join('; ')}.` : 'Nadie más espera.'}`;
	}
}
