import { mostrar } from '../../../nucleo/textos.js';
import { GrafoEnOrden, escribirCiclo } from './orden.js';
import { GRAFOS } from './grafos.js';

/**
 * El camino más corto desde un origen: primero se ponen los vértices en orden y
 * después se recorren una sola vez, de izquierda a derecha.
 */
export class CaminoCorto extends GrafoEnOrden {
	static ejemplos = GRAFOS;
	static conPeso = true;

	limpiar() {
		this.orden = [];
		this.ordenando = false;
		// Cuando el orden está completo, el dibujo coloca los vértices en fila.
		this.enFila = false;
		this.olvidarCaminos();
	}

	olvidarCaminos() {
		this.origen = null;
		// La tabla: por cada vértice, su mejor distancia conocida y de quién se viene.
		this.distancia = {};
		this.previo = {};
		this.mirados = [];
		this.actual = null;
		// Lo que costaría llegar a un vecino por el actual, antes de decidir.
		this.propuesta = null;
		this.camino = [];
		this.completo = false;
	}

	// ---- Lo que cambia entre el más corto y el más largo ----------------------

	mejora(nueva, antes) { return nueva < antes; }

	get sinCamino() { return Infinity; }

	/** Hay frases que dicen «menos» y otras que dicen «más». */
	texto(clave) { return clave; }

	// ---- Operaciones ----------------------------------------------------------

	recorrer({ origen }) {
		this.olvidarCaminos();
		if (!this.vertice(origen)) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		if (this.enFila) {
			this.paso('orden.yaEsta');
		}
		else if (!this.ordenar()) {
			return;
		}
		this.empezar(this.vertice(origen));
		for (const id of this.orden.slice(this.orden.indexOf(origen))) {
			this.atender(this.vertice(id));
		}
		this.terminar();
	}

	leerCamino({ destino }) {
		this.camino = [];
		const meta = this.vertice(destino);
		if (!meta) {
			this.paso('grafo.noEsta', { vertice: destino });
			return;
		}
		if (!this.completo) {
			this.paso('leer.sinTabla', { destino: meta });
			return;
		}
		const origen = this.vertice(this.origen);
		if (!(destino in this.distancia)) {
			this.contarPaso('leer.noSeLlega', { origen, destino: meta }, { activo: [`dist.${destino}`], descartado: [meta] });
			return;
		}
		this.camino = [destino];
		while (this.camino[0] !== this.origen) {
			const v = this.vertice(this.camino[0]);
			const previo = this.vertice(this.previo[v.id]);
			this.camino.unshift(previo.id);
			this.contarPaso(v === meta ? 'camino.empieza' : 'camino.atras', { v, previo }, { activo: [`previo.${v.id}`] });
		}
		const datos = { origen, destino: meta, camino: this.camino.join(' → '), distancia: this.distancia[destino].v };
		this.contarPaso(meta === origen ? 'camino.mismo' : this.texto('camino.fin'), datos);
	}

	// ---- Primera parte: el orden ----------------------------------------------

	/** Coloca una y otra vez a quien ya no espera a nadie. Falso si hay un ciclo. */
	ordenar() {
		this.orden = [];
		this.ordenando = true;
		this.paso('orden.empieza', {}, { activo: this.vertices.filter(v => this.porColocar(v.id) === 0) });
		const descontadas = () => this.aristas.filter(e => this.orden.includes(e.de));
		while (this.orden.length < this.vertices.length) {
			const v = this.siguienteLibre();
			if (!v) {
				const ciclo = this.buscarCiclo();
				this.paso('orden.ciclo', { ciclo: escribirCiclo(ciclo) }, { visitado: this.orden, descartado: descontadas(), error: [...ciclo, ...this.flechasDe(ciclo)] });
				return false;
			}
			const suyas = this.salientes(v.id);
			this.orden.push(v.id);
			this.paso(suyas.length > 0 ? 'orden.sigue' : 'orden.sigueSinFlechas', { v, puesto: this.orden.length, vecinos: suyas.map(n => n.vertice) },
				{ visitado: this.orden.slice(0, -1), activo: [v, `puesto.${v.id}`], descartado: descontadas() });
		}
		this.ordenando = false;
		this.enFila = true;
		this.paso(this.aristas.length > 0 ? 'orden.fila' : 'orden.filaSinFlechas', { n: this.orden.length });
		return true;
	}

	// ---- Segunda parte: de izquierda a derecha --------------------------------

	empezar(origen) {
		this.origen = origen.id;
		this.distancia[origen.id] = this.dato(0);
		this.contarPaso(this.vertices.length === 1 ? 'inicio.solo' : 'inicio', { origen, infinito: this.sinCamino }, { nuevo: [origen, this.distancia[origen.id]] });
		const antes = this.orden.slice(0, this.orden.indexOf(origen.id)).map(id => this.vertice(id));
		if (antes.length > 0) {
			this.contarPaso('antes', { origen, antes, n: antes.length }, { descartado: antes, activo: [origen] });
		}
	}

	atender(actual) {
		this.actual = actual.id;
		this.contar('visitas');
		// Sus flechas, también de izquierda a derecha.
		const vecinos = this.salientes(actual.id).sort((p, q) => this.orden.indexOf(p.vertice.id) - this.orden.indexOf(q.vertice.id));
		const distancia = this.distancia[actual.id]?.v;
		const aqui = { activo: [actual, `fila.${actual.id}`] };
		if (distancia === undefined && vecinos.length === 0) {
			this.contarPaso('salta.sinFlechas', { actual, infinito: this.sinCamino }, aqui);
		}
		else if (distancia === undefined) {
			this.contarPaso('salta', { actual, infinito: this.sinCamino }, aqui, { respuesta: 1 });
		}
		else if (vecinos.length === 0) {
			this.contarPaso('turno.sinFlechas', { actual, distancia }, aqui);
		}
		else {
			if (actual.id !== this.origen) {
				this.contarPaso('turno', { actual, distancia }, aqui);
			}
			vecinos.forEach(n => this.mirarFlecha(actual, n));
		}
		this.mirados.push(actual.id);
		this.actual = null;
	}

	mirarFlecha(actual, { vertice: vecino, arista }) {
		this.contar('aristas');
		const base = this.distancia[actual.id].v;
		const antes = this.distancia[vecino.id]?.v;
		const total = base + arista.peso;
		const cuenta = `${mostrar(base)} ${arista.peso < 0 ? '−' : '+'} ${Math.abs(arista.peso)} = ${mostrar(total)}`;
		const propuesta = this.dato(total);
		const datos = { actual, vecino, cuenta, base, peso: arista.peso, antes };
		this.propuesta = { de: actual.id, para: vecino.id, cuenta };
		if (antes === undefined || this.mejora(total, antes)) {
			this.distancia[vecino.id] = propuesta;
			this.previo[vecino.id] = actual.id;
			const clave = antes === undefined ? 'primera' : this.texto('mejora');
			this.contarPaso(clave, datos, { activo: [actual], nuevo: [vecino, arista, propuesta] }, antes === undefined ? {} : { respuesta: 0 });
		}
		else {
			// En un empate valdría cualquiera de los dos caminos: ahí no se pregunta.
			this.contarPaso(total === antes ? 'empate' : this.texto('peor'), { ...datos, previo: this.vertice(this.previo[vecino.id]) },
				{ activo: [actual], comparando: [vecino, this.distancia[vecino.id]], descartado: [arista] }, total === antes ? {} : { respuesta: 1 });
		}
		this.propuesta = null;
	}

	terminar() {
		this.completo = true;
		const origen = this.vertice(this.origen);
		const desde = this.orden.indexOf(origen.id);
		const faltan = this.orden.slice(desde).filter(id => !(id in this.distancia)).map(id => this.vertice(id));
		if (faltan.length > 0) {
			this.contarPaso('faltan', { origen, faltan }, { descartado: faltan });
		}
		const flechas = this.cuenta.aristas || 0;
		this.contarPaso(flechas > 0 ? this.texto('fin') : 'fin.sinFlechas', { origen, flechas });
	}

	/** Un paso con lo que se ve siempre: los ya mirados y los caminos que son definitivos. */
	contarPaso(clave, datos = {}, marcas = {}, extra = {}) {
		const leyendo = this.camino.length > 0;
		const llegadas = leyendo ? this.camino.slice(1) : [...this.mirados, this.actual].filter(v => v in this.previo);
		const flechas = llegadas.map(v => this.aristaEntre(this.previo[v], v));
		const fondo = leyendo
			? { solucion: [...this.camino, ...flechas] }
			: { visitado: this.mirados.filter(v => v in this.distancia), solucion: flechas };
		this.paso(clave, datos, { ...fondo, ...marcas }, extra);
	}

	describir() {
		if (this.origen === null) {
			return super.describir();
		}
		const partes = this.orden.map(v => `${v} a ${mostrar(this.distancia[v]?.v ?? this.sinCamino)}${v in this.previo ? ` por ${this.previo[v]}` : ''}`);
		return `Distancias conocidas desde ${this.origen}: ${partes.join('; ')}.`;
	}
}

/** El mismo recorrido, quedándose siempre con lo que suma más. */
export class CaminoLargo extends CaminoCorto {
	mejora(nueva, antes) { return nueva > antes; }

	get sinCamino() { return -Infinity; }

	texto(clave) { return `${clave}.largo`; }
}
