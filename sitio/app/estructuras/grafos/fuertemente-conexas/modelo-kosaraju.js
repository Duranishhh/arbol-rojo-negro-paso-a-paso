import { enumerar } from '../../../nucleo/textos.js';
import { ConGrupos, aMedias, enPila } from './modelo.js';

/**
 * Dos recorridos: el primero apila cada vértice al terminar con él; el segundo,
 * con las flechas al revés, los va cogiendo desde arriba.
 */
export class Kosaraju extends ConGrupos {
	buscar({ origen }) {
		if (!this.preparar(origen)) {
			return;
		}
		this.recorrerTodo(origen, v => !this.visto(v), v => this.apilarDesde(v));
		this.girar();
		while (this.pila.length > 0) {
			this.sacarGrupo();
		}
		this.acabar();
	}

	// ---- Primera parte: apilar al terminar ------------------------------------

	apilarDesde(inicio) {
		const clave = this.pila.length === 0 ? 'inicio' : 'otro';
		this.abrir(inicio.id);
		this.contarRecorrido(clave, { v: inicio });
		let bajados = [];
		while (this.abiertos.length > 0) {
			const actual = this.abiertos.at(-1);
			const siguiente = this.vecinos(actual).find(n => !this.visto(n.vertice.id));
			if (siguiente) {
				this.abrir(siguiente.vertice.id, siguiente.arista.id);
				bajados.push(siguiente.vertice);
				continue;
			}
			this.contarBajada(bajados);
			this.cerrar(actual, bajados.length > 0);
			bajados = [];
		}
	}

	abrir(v, arista = null) {
		this.abiertos.push(v);
		this.llegada[v] = arista;
		this.contar('visitas');
	}

	/** Bajar varios seguidos es un solo paso: aquí lo que importa es el orden en que se termina. */
	contarBajada(bajados) {
		if (bajados.length > 0) {
			const desde = this.abiertos[this.abiertos.length - bajados.length - 1];
			this.contarRecorrido('baja', { desde: this.vertice(desde), nuevos: bajados });
		}
	}

	cerrar(v, preguntar) {
		const abiertos = [...this.abiertos];
		this.contar('aristas', this.vecinos(v).length);
		this.abiertos.pop();
		this.pila.push(v);
		const vuelve = this.abiertos.at(-1);
		// Solo se pregunta al tocar fondo. A la vuelta ya se sabe.
		const opciones = [...new Set([abiertos[0], ...abiertos.slice(-2)])].sort();
		this.contarRecorrido(vuelve ? 'termina' : 'termina.ultimo', { v: this.vertice(v), vuelve: vuelve ? this.vertice(vuelve) : '' }, { nuevo: [enPila(v)] },
			preguntar && opciones.length > 1 ? { respuesta: { correcta: opciones.indexOf(v), opciones } } : {});
	}

	contarRecorrido(clave, datos, marcas = {}, extra = {}) {
		const abiertos = [...this.abiertos];
		const actual = abiertos.pop();
		this.paso(clave, datos, { visitado: this.pila, frontera: abiertos, solucion: this.caminoAbierto(), activo: actual ? [actual, aMedias(actual)] : [], ...marcas }, extra);
	}

	// ---- Segunda parte: dar la vuelta -----------------------------------------

	girar() {
		this.girado = true;
		const cima = this.vertice(this.pila.at(-1));
		this.paso(this.aristas.length > 0 ? 'gira' : 'gira.nada', { cima }, { visitado: this.pila, nuevo: this.aristas });
		this.paso('lee', { cima }, { visitado: this.pila, activo: [cima, enPila(cima.id)] });
	}

	// ---- Tercera parte: un grupo cada vez -------------------------------------

	sacarGrupo() {
		const saltados = [];
		while (this.grupoDe(this.pila.at(-1))) {
			saltados.push(this.pila.pop());
		}
		if (this.pila.length === 0) {
			this.paso('pila.vacia', { saltados: enumerar(saltados) });
			return;
		}
		const inicio = this.pila.at(-1);
		if (saltados.length > 0) {
			this.paso('grupo.salta', { v: this.vertice(inicio), saltados: enumerar(saltados) }, { visitado: this.sinGrupo(), activo: [inicio, enPila(inicio)] }, { respuesta: this.preguntaQuienEmpieza(saltados) });
		}
		this.formarGrupo(this.pila.pop());
	}

	formarGrupo(inicio) {
		const { miembros, usadas, barrera } = this.alcanzarSinGrupo(inicio);
		const frenan = [...new Set(barrera.map(e => this.alOtroLado(e)))].sort();
		const respuesta = this.preguntaAQuienLlega(miembros.slice(1), frenan);
		this.agrupar(miembros);
		this.paso(this.claveDeGrupo(miembros, frenan), { v: this.vertice(inicio), otros: enumerar(miembros.slice(1).sort()), frenan: enumerar(frenan), n: barrera.length }, { visitado: this.sinGrupo(), activo: [inicio], solucion: usadas, descartado: barrera }, { respuesta });
	}

	claveDeGrupo(miembros, frenan) {
		return `grupo.${miembros.length > 1 ? 'forma' : 'solo'}${frenan.length > 0 ? '.frena' : ''}`;
	}

	/** Todo lo que se alcanza sin pasar por quien ya tiene grupo. */
	alcanzarSinGrupo(inicio) {
		const miembros = [inicio];
		const [usadas, barrera] = [[], []];
		for (const v of miembros) {
			this.contar('visitas');
			for (const e of this.salidas(v)) {
				this.contar('aristas');
				const otro = this.alOtroLado(e);
				if (this.grupoDe(otro)) {
					barrera.push(e);
				}
				else if (!miembros.includes(otro)) {
					miembros.push(otro);
					usadas.push(e);
				}
			}
		}
		return { miembros, usadas, barrera };
	}

	/** Las flechas que ahora salen de un vértice, por orden alfabético de su destino. */
	salidas(v) {
		return this.aristas.filter(e => (this.girado ? e.a : e.de) === v).sort((p, q) => (this.alOtroLado(p) < this.alOtroLado(q) ? -1 : 1));
	}

	alOtroLado(e) {
		return this.girado ? e.de : e.a;
	}

	acabar() {
		this.girado = false;
		if (this.aristas.length > 0) {
			this.paso('devuelve', {}, { nuevo: this.aristas });
		}
		this.terminar('resumen.derecha');
	}

	// ---- Predecir -------------------------------------------------------------

	/** El despiste es coger al de arriba aunque ya tenga grupo. */
	preguntaQuienEmpieza(saltados) {
		const libres = this.sinGrupo();
		if (libres.length < 2) {
			return undefined;
		}
		const opciones = [saltados[0], libres.at(-1), libres[0]].sort();
		return { correcta: opciones.indexOf(libres.at(-1)), opciones };
	}

	/** Solo tiene gracia si hay flechas hacia alguien que ya tiene grupo. */
	preguntaAQuienLlega(otros, frenan) {
		if (frenan.length === 0) {
			return undefined;
		}
		const todos = `A ${enumerar([...otros, ...frenan].sort())}`;
		return otros.length === 0
			? { correcta: 0, opciones: ['A nadie', todos] }
			: { correcta: 1, opciones: ['A nadie', `Solo a ${enumerar([...otros].sort())}`, todos] };
	}

	// ---- Consultas ------------------------------------------------------------

	visto(v) {
		return v in this.llegada;
	}

	/** Los de la pila que todavía esperan grupo, de abajo arriba. */
	sinGrupo() {
		return this.pila.filter(v => !this.grupoDe(v));
	}
}

/** El error más repetido: hacer el segundo recorrido sin dar la vuelta a las flechas. */
export class KosarajuSinGirar extends Kosaraju {
	/** La primera parte es la misma: aquí se resume en un paso. */
	contarRecorrido() {}

	girar() {
		const cima = this.vertice(this.pila.at(-1));
		this.paso('error.apilada', { cima }, { visitado: this.pila, activo: [enPila(cima.id)] });
		this.paso('error.sinGirar', { cima }, { visitado: this.pila, error: this.aristas });
	}

	claveDeGrupo(miembros) {
		return miembros.length > 1 ? 'error.forma' : 'error.solo';
	}

	preguntaAQuienLlega() {
		return undefined;
	}

	acabar() {
		const culpable = this.vertices.find(v => !this.vuelveASuGrupo(v.id));
		if (!culpable) {
			this.paso('error.suerte');
			return;
		}
		// Alguien de su mismo grupo que llega hasta él y al que no puede volver.
		const { miembros } = this.grupoDe(culpable.id);
		const perdido = miembros.find(u => this.alcanzables(u).has(culpable.id) && !this.alcanzables(culpable.id).has(u));
		this.paso('error.mezcla', { v: culpable, u: this.vertice(perdido) }, { error: [culpable, perdido] });
	}

	vuelveASuGrupo(v) {
		const alcanza = this.alcanzables(v);
		return this.grupoDe(v).miembros.every(u => alcanza.has(u));
	}
}
