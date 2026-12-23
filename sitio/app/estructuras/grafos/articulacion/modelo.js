import { enumerar } from '../../../nucleo/textos.js';
import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';

/** Cuántas veces se pregunta lo mismo en una operación: más, cansa. */
const VECES = 2;

/**
 * Lo que comparten las dos búsquedas: un recorrido en profundidad que apunta de
 * cada vértice su número de llegada y su alcance. Las variantes solo deciden qué
 * se concluye al volver de un vértice a aquel desde el que se llegó.
 */
class Cortes extends GrafoEditable {
	static ejemplos = GRAFOS;
	/** Con qué estado se señala lo que se ha encontrado. */
	static marca = 'encontrado';

	/** Todo lo que sigue guarda nombres de vértices y de aristas. */
	limpiar() {
		// Por orden de llegada: el 1 es el primero.
		this.numero = {};
		// El número más bajo al que se sabe volver con un salto.
		this.alcance = {};
		// De dónde se llegó a cada vértice: { padre, arista }. El primero no tiene.
		this.llegada = {};
		// De cada arista ya mirada: 'arbol' si se entró por ella, 'vuelta' si lleva a uno anterior.
		this.clase = {};
		// Los que siguen a medias. El último es donde estamos.
		this.abiertos = [];
		// Los vértices o las aristas que, si fallan, parten el grafo.
		this.debiles = [];
		this.preguntado = {};
		// Lo que se imagina roto y en qué trozos queda lo demás.
		this.prueba = null;
	}

	// ---- El recorrido ---------------------------------------------------------

	buscar({ origen }) {
		this.limpiar();
		const inicio = this.vertice(origen);
		if (!inicio) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		for (const v of [inicio, ...this.vertices]) {
			if (!(v.id in this.numero)) {
				this.entrar(v, null);
				this.contarPaso(v === inicio ? 'inicio' : 'otro', { v, numero: this.numero[v.id] });
				this.visitar(v);
				this.cerrarInicio(v);
				this.abiertos.pop();
			}
		}
		this.concluir();
	}

	entrar(v, llegada) {
		this.numero[v.id] = this.alcance[v.id] = Object.keys(this.numero).length + 1;
		this.llegada[v.id] = llegada;
		this.abiertos.push(v.id);
		this.contar('visitas');
	}

	visitar(v) {
		for (const { vertice: w, arista } of this.vecinos(v.id)) {
			// Cada arista se mira una vez: ni la de llegada ni las que ya se vieron desde la otra punta.
			if (arista.id in this.clase) {
				continue;
			}
			this.contar('aristas');
			if (w.id in this.numero) {
				this.mirarVuelta(v, w, arista);
				continue;
			}
			this.clase[arista.id] = 'arbol';
			this.entrar(w, { padre: v.id, arista: arista.id });
			this.contarPaso('baja', { v, w, numero: this.numero[w.id] });
			// La llamada a sí misma: mientras dura, v espera a medias.
			this.visitar(w);
			this.abiertos.pop();
			this.volver(v, w, arista);
		}
	}

	/** Una arista hacia alguien conocido: por ahí se vuelve sin usar la de llegada. */
	mirarVuelta(v, w, arista) {
		const antes = this.alcance[v.id];
		const numero = this.numero[w.id];
		this.clase[arista.id] = 'vuelta';
		this.alcance[v.id] = Math.min(antes, numero);
		const doble = this.llegada[v.id].padre === w.id;
		const clave = numero >= antes ? 'vuelta.igual' : doble ? 'vuelta.doble' : 'vuelta';
		this.contarPaso(clave, { v, w, antes, numero }, { comparando: [arista] }, doble || numero === antes ? {} : this.preguntar(clave, numero < antes ? 0 : 1));
	}

	/** Lo que alcanza el hijo también lo alcanza el padre, pasando por él. Devuelve si ha mejorado. */
	heredar(v, w) {
		const mejora = this.alcance[w.id] < this.alcance[v.id];
		this.alcance[v.id] = Math.min(this.alcance[v.id], this.alcance[w.id]);
		return mejora;
	}

	/** Los datos con los que se juzga a un vértice, v, al volver a él desde otro, w. */
	datosDeVuelta(v, w) {
		const colgados = this.colgadosDe(w.id);
		return { v, w, numero: this.numero[v.id], alcance: this.alcance[w.id], antes: this.alcance[v.id], colgados: enumerar(colgados), n: colgados.length };
	}

	// ---- Lo que cada variante decide ------------------------------------------

	volver() {}
	cerrarInicio() {}
	concluir() {}

	// ---- Consultas ------------------------------------------------------------

	hijosDe(v) {
		return Object.keys(this.numero).filter(w => this.llegada[w]?.padre === v);
	}

	/** Un vértice y todos aquellos a los que se llegó a través de él. */
	colgadosDe(v) {
		return [v, ...this.hijosDe(v).flatMap(w => this.colgadosDe(w))];
	}

	/** Todos a los que se llega desde uno, sin pasar por el vértice o la arista que falla. */
	alcanzables(origen, falla) {
		const vistos = [origen];
		for (const v of vistos) {
			for (const { vertice: w, arista } of this.vecinos(v)) {
				if (w.id !== falla && arista.id !== falla && !vistos.includes(w.id)) {
					vistos.push(w.id);
				}
			}
		}
		return vistos.sort();
	}

	/** En cuántos trozos quedan estos vértices si falla algo. */
	trozosSin(falla, vertices) {
		const trozos = [];
		for (const v of vertices) {
			if (!trozos.some(t => t.includes(v))) {
				trozos.push(this.alcanzables(v, falla));
			}
		}
		return trozos;
	}

	// ---- Contar ---------------------------------------------------------------

	/** La respuesta a una pregunta, mientras no se haya hecho ya varias veces. */
	preguntar(cual, respuesta) {
		this.preguntado[cual] = (this.preguntado[cual] || 0) + 1;
		return this.preguntado[cual] <= VECES ? { respuesta } : {};
	}

	/** Un paso con lo que siempre se señala, más las marcas propias del momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const propias = new Set(Object.values(marcas).flat().map(cosa => cosa.id ?? cosa));
		const actual = this.abiertos.at(-1);
		const libres = lista => lista.filter(id => id !== actual && !propias.has(id));
		const sinMas = lista => libres(lista).filter(id => !this.debiles.includes(id));
		this.paso(clave, datos, {
			visitado: sinMas(Object.keys(this.numero).filter(v => !this.abiertos.includes(v))),
			frontera: sinMas(this.abiertos),
			activo: actual && !propias.has(actual) ? [actual] : [],
			[this.constructor.marca]: libres(this.debiles),
			...marcas
		}, extra);
	}

	describir() {
		const llegados = Object.keys(this.numero);
		if (this.prueba) {
			return `${super.describir()} Se imagina que falla ${this.prueba.nombre}. Trozos: ${this.prueba.trozos.map(t => t.join(' ')).join('; ') || 'ninguno'}.`;
		}
		if (llegados.length === 0) {
			return super.describir();
		}
		const numeros = llegados.map(v => `${v}, llegada ${this.numero[v]} y alcance ${this.alcance[v]}`);
		return `${super.describir()} Recorrido: ${numeros.join('; ')}. Puntos débiles: ${this.nombresDebiles() || 'ninguno por ahora'}.`;
	}
}

/** Vértices que, si fallan, separan a otros. */
export class Articulaciones extends Cortes {
	volver(v, w) {
		const datos = this.datosDeVuelta(v, w);
		if (this.llegada[v.id] === null) {
			this.contarRama(v, w, datos);
			return;
		}
		this.contar('comparaciones');
		if (datos.alcance < datos.numero) {
			const clave = this.heredar(v, w) ? 'pasa' : 'pasa.igual';
			this.contarPaso(clave, datos, { comparando: [w] }, this.preguntar('pasa', 1));
			return;
		}
		if (this.debiles.includes(v.id)) {
			this.contarPaso('corta.otra', datos, { comparando: [w], encontrado: this.debiles });
			return;
		}
		this.debiles.push(v.id);
		const clave = datos.alcance === datos.numero ? 'corta.justo' : 'corta.nada';
		this.contarPaso(clave, datos, { comparando: [w], encontrado: this.debiles }, this.preguntar('corta', 0));
	}

	/** Antes del primero no hay nadie, así que no se compara: se cuentan las ramas que salen de él. */
	contarRama(v, w, datos) {
		const ramas = this.hijosDe(v.id).length;
		if (ramas === 1) {
			this.contarPaso('raiz.primera', datos, { comparando: [w] });
			return;
		}
		if (ramas === 2) {
			this.debiles.push(v.id);
		}
		this.contarPaso(ramas === 2 ? 'raiz.segunda' : 'raiz.otra', datos, { comparando: [w], encontrado: this.debiles }, ramas === 2 ? { respuesta: 0 } : {});
	}

	cerrarInicio(v) {
		const ramas = this.hijosDe(v.id).length;
		if (ramas === 0) {
			this.contarPaso('raiz.sola', { v });
		}
		else if (ramas === 1) {
			this.contarPaso('raiz.una', { v }, {}, this.preguntar('raiz', 1));
		}
	}

	concluir() {
		const clave = this.aristas.length === 0 ? 'fin.sueltos' : this.debiles.length > 0 ? 'fin.hay' : 'fin.ninguno';
		this.contarPaso(clave, { lista: this.nombresDebiles(), n: this.debiles.length });
	}

	nombresDebiles() {
		return enumerar([...this.debiles].sort());
	}

	/** Se imagina que un vértice falla y se mira cómo quedan los que llegaban a él. */
	fallar({ vertice }) {
		this.limpiar();
		const v = this.vertice(vertice);
		if (!v) {
			this.paso('grafo.noEsta', { vertice });
			return;
		}
		const suyas = this.vecinos(v.id).map(n => n.arista);
		if (suyas.length === 0) {
			this.paso('falla.suelto', { v }, { activo: [v] });
			return;
		}
		this.prueba = { nombre: v.id, rotos: [v.id, ...suyas.map(e => e.id)], trozos: [] };
		this.paso('falla.vertice', { v, n: suyas.length }, { borrar: this.prueba.rotos });
		const trozos = this.trozosSin(v.id, this.vecinos(v.id).map(n => n.vertice.id));
		this.prueba.trozos = trozos;
		if (trozos.flat().length === 1) {
			this.paso('falla.queda', { v, w: this.vertice(trozos[0][0]) });
			return;
		}
		this.paso(trozos.length > 1 ? 'falla.parte' : 'falla.aguanta', { v, n: trozos.length, trozos: enTrozos(trozos) }, {}, { respuesta: trozos.length > 1 ? 0 : 1 });
	}
}

/** Aristas que, si fallan, separan sus dos puntas. */
export class Puentes extends Cortes {
	static marca = 'solucion';

	volver(v, w, arista) {
		const datos = { ...this.datosDeVuelta(v, w), arista: nombrar(v.id, w.id, arista) };
		this.contar('comparaciones');
		if (datos.alcance > datos.numero) {
			this.debiles.push(arista.id);
			this.contarPaso('puente', datos, { comparando: [w], solucion: this.debiles }, this.preguntar('puente', 1));
			return;
		}
		const mejora = this.heredar(v, w);
		const clave = datos.alcance === datos.numero ? 'rodeo.justo' : mejora ? 'rodeo' : 'rodeo.igual';
		this.contarPaso(clave, datos, { comparando: [w] }, this.preguntar('rodeo', 0));
	}

	concluir() {
		const n = this.debiles.length;
		const clave = this.aristas.length === 0 ? 'fin.sinAristas' : n === 0 ? 'fin.sinPuentes' : n === this.aristas.length ? 'fin.todas' : 'fin.puentes';
		this.contarPaso(clave, { lista: this.nombresDebiles(), n });
	}

	nombresDebiles() {
		return enumerar(this.aristas.filter(e => this.debiles.includes(e.id)).map(e => nombrar(e.de, e.a, e).texto));
	}

	/** Se imagina que una arista falla y se busca otro camino entre sus dos puntas. */
	fallar({ de, a }) {
		this.limpiar();
		const arista = this.vertice(de) && this.vertice(a) && this.aristaEntre(de, a);
		if (!arista) {
			this.paso('falla.noUnidos', { de, a });
			return;
		}
		const datos = { de: this.vertice(de), a: this.vertice(a), arista: nombrar(de, a, arista) };
		this.prueba = { nombre: datos.arista.texto, rotos: [arista.id], trozos: [] };
		this.paso('falla.arista', datos, { borrar: [arista] });
		this.prueba.trozos = this.trozosSin(arista.id, [de, a]);
		if (this.prueba.trozos.length > 1) {
			this.paso('falla.puente', { ...datos, trozos: enTrozos(this.prueba.trozos) }, {}, { respuesta: 1 });
			return;
		}
		const camino = this.caminoSin(arista.id, de, a);
		const clave = camino.vertices.length === 2 ? 'falla.doble' : 'falla.rodeo';
		this.paso(clave, { ...datos, camino: camino.vertices.join(' → ') }, { activo: camino.aristas }, { respuesta: 0 });
	}

	/** El camino con menos aristas entre dos vértices, sin usar la que falla. */
	caminoSin(falla, de, a) {
		const caminos = { [de]: { vertices: [de], aristas: [] } };
		for (const cola = [de]; cola.length > 0;) {
			const v = cola.shift();
			for (const { vertice: w, arista } of this.vecinos(v)) {
				if (arista.id !== falla && !(w.id in caminos)) {
					caminos[w.id] = { vertices: [...caminos[v].vertices, w.id], aristas: [...caminos[v].aristas, arista.id] };
					cola.push(w.id);
				}
			}
		}
		return caminos[a];
	}
}

/** Una arista se nombra por sus dos puntas, y queda enlazada con su dibujo. */
const nombrar = (de, a, arista) => ({ texto: `${de}–${a}`, id: arista.id });

const enTrozos = trozos => trozos.map(t => enumerar(t)).join('; ');
