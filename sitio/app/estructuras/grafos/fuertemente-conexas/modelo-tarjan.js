import { enumerar } from '../../../nucleo/textos.js';
import { ConGrupos, enPila } from './modelo.js';

/** Un solo recorrido: cada vértice sabe hasta dónde puede volver. */
export class Tarjan extends ConGrupos {
	limpiar() {
		super.limpiar();
		// Por orden de llegada: el 1 es el primero.
		this.numero = {};
		// El número más bajo de la pila al que se sabe volver.
		this.alcance = {};
	}

	buscar({ origen }) {
		if (!this.preparar(origen)) {
			return;
		}
		this.recorrerTodo(origen, v => !(v in this.numero), v => {
			this.entrar(v.id);
			this.contarPaso(this.numero[v.id] === 1 ? 'tarjan.inicio' : 'tarjan.otro', { v, numero: this.numero[v.id] });
			this.visitar(v);
		});
		this.terminar('resumen.izquierda');
	}

	entrar(v, arista = null) {
		this.numero[v] = this.alcance[v] = Object.keys(this.numero).length + 1;
		this.pila.push(v);
		this.abiertos.push(v);
		this.llegada[v] = arista;
		this.contar('visitas');
	}

	visitar(v) {
		for (const { vertice: w, arista } of this.vecinos(v.id)) {
			this.contar('aristas');
			if (w.id in this.numero) {
				this.mirarVisitado(v, w, arista);
				continue;
			}
			this.entrar(w.id, arista.id);
			this.contarPaso('tarjan.entra', { de: v, v: w, numero: this.numero[w.id] });
			// La llamada a sí mismo: mientras dura, v espera a medias.
			this.visitar(w);
			this.heredar(v, w);
		}
		this.salir(v);
	}

	/** Una flecha hacia alguien conocido solo cuenta si sigue en la pila. */
	mirarVisitado(v, w, arista) {
		const antes = this.alcance[v.id];
		const datos = { v, w, antes, numero: this.numero[w.id] };
		const respuesta = this.numero[w.id] < antes ? { respuesta: this.pila.includes(w.id) ? 0 : 1 } : {};
		if (!this.pila.includes(w.id)) {
			this.contarPaso('tarjan.cerrada', datos, { descartado: [arista] }, respuesta);
			return;
		}
		if (this.numero[w.id] >= antes) {
			this.contarPaso('tarjan.igual', datos, { comparando: [arista] });
			return;
		}
		this.alcance[v.id] = this.numero[w.id];
		this.contarPaso(this.abiertos.includes(w.id) ? 'tarjan.vuelve' : 'tarjan.vuelve.terminado', datos, { comparando: [arista] }, respuesta);
	}

	/** Al volver de un hijo que no cerró grupo, lo que él alcanza también cuenta. */
	heredar(v, hijo) {
		const antes = this.alcance[v.id];
		if (!this.grupoDe(hijo.id) && this.alcance[hijo.id] < antes) {
			this.alcance[v.id] = this.alcance[hijo.id];
			this.contarPaso('tarjan.hereda', { v, hijo, antes, alcance: this.alcance[v.id] });
		}
	}

	salir(v) {
		const datos = { v, numero: this.numero[v.id], alcance: this.alcance[v.id] };
		if (this.alcance[v.id] < this.numero[v.id]) {
			this.abiertos.pop();
			this.contarPaso('tarjan.queda', datos, {}, { respuesta: 1 });
			return;
		}
		const encima = this.pila.slice(this.pila.indexOf(v.id));
		if (encima.length > 1) {
			this.contarPaso('tarjan.primero', datos, { encontrado: [v.id, enPila(v.id)] }, { respuesta: 0 });
		}
		this.abiertos.pop();
		this.pila.splice(-encima.length);
		this.agrupar(encima);
		this.contarPaso(encima.length > 1 ? 'tarjan.saca' : 'tarjan.solo', { ...datos, miembros: enumerar([...encima].reverse()) }, {}, encima.length > 1 ? {} : { respuesta: 0 });
	}

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const abiertos = [...this.abiertos];
		const actual = abiertos.pop();
		const terminados = this.pila.filter(v => !this.abiertos.includes(v));
		const enLosDos = lista => lista.flatMap(v => [v, enPila(v)]);
		this.paso(clave, datos, { visitado: enLosDos(terminados), frontera: abiertos, solucion: this.caminoAbierto(), activo: actual ? enLosDos([actual]) : [], ...marcas }, extra);
	}
}
