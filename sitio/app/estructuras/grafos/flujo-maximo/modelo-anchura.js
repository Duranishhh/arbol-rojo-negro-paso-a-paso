import { FlujoMaximo, idDeTramo, enumerar } from './modelo.js';

/** Edmonds y Karp: se busca en anchura, así que siempre se usa el camino con menos aristas. */
export class PorAnchura extends FlujoMaximo {
	olvidarBusqueda() {
		super.olvidarBusqueda();
		this.cola = [];
		// Cuántas aristas hay desde la fuente y por qué tramo se llegó a cada uno.
		this.distancia = {};
		this.previo = {};
		// Los que ya han salido de la cola.
		this.mirados = [];
	}

	buscar(conDetalle) {
		this.descubrir(this.fuente, 0);
		if (conDetalle) {
			this.contarPaso('ola.inicio', this.extremos(), { frontera: this.enEspera() });
		}
		while (this.cola.length > 0) {
			const v = this.cola.shift().v;
			this.mirados.push(v);
			const nuevos = this.descubrirDesde(v);
			if (this.sumidero in this.distancia) {
				this.camino = this.leerHaciaAtras();
				this.cola = [];
			}
			if (conDetalle) {
				this.contarOla(v, nuevos);
			}
			if (this.camino.length > 0) {
				return true;
			}
		}
		return false;
	}

	/** Entran en la cola los vecinos con sitio a los que aún no se había llegado. */
	descubrirDesde(v) {
		const nuevos = [];
		for (const tramo of this.salidas(v)) {
			if (!(tramo.a in this.distancia)) {
				this.previo[tramo.a] = tramo;
				nuevos.push(this.descubrir(tramo.a, this.distancia[v] + 1));
			}
		}
		return nuevos;
	}

	descubrir(v, distancia) {
		const ficha = this.dato(v);
		this.distancia[v] = distancia;
		this.alcanzados.push(v);
		this.cola.push(ficha);
		return ficha;
	}

	leerHaciaAtras() {
		const camino = [];
		for (let v = this.sumidero; v !== this.fuente; v = camino[0].de) {
			camino.unshift(this.previo[v]);
		}
		return camino;
	}

	contarOla(v, nuevos) {
		const datos = { ...this.extremos(), v: this.vertice(v), cuantos: nuevos.length, nuevos: enumerar(nuevos.map(f => f.v)), n: this.distancia[v] + 1 };
		if (this.camino.length > 0) {
			this.contarPaso('ola.llega', { ...datos, camino: this.ruta() });
			return;
		}
		this.contarPaso(nuevos.length > 0 ? 'ola' : 'ola.nada', datos, { activo: [v], nuevo: [...nuevos, ...nuevos.map(f => idDeTramo(this.previo[f.v]))] });
	}

	presentar(conDetalle) {
		if (!conDetalle) {
			this.contarPaso('corto', { ...this.extremos(), camino: this.ruta(), n: this.camino.length }, {}, { respuesta: 0 });
		}
		this.contarVueltas();
	}

	enEspera() {
		return this.cola.map(f => f.v);
	}

	/** Durante la búsqueda se ven los mirados, los que esperan y por dónde se llegó a ellos. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const buscando = this.camino.length === 0 && this.lado.length === 0;
		const propias = buscando ? { visitado: [...this.mirados.filter(v => !marcas.activo?.includes(v)), ...Object.values(this.previo).map(idDeTramo)], frontera: this.enEspera() } : {};
		super.contarPaso(clave, datos, { ...propias, ...marcas }, extra);
	}
}
