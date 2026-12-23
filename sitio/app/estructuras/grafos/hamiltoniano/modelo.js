import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Si la búsqueda da más vueltas atrás que estas, solo se cuentan una a una las primeras. */
const VUELTAS_ENTERAS = 9;
const VUELTAS_CONTADAS = 5;
/** Tope de avances: con doce vértices muy unidos se tardaría demasiado. */
const MAX_AVANCES = 50000;

/**
 * Búsqueda con vuelta atrás: se alarga un camino mientras se puede y, cuando no,
 * se deshace lo justo para probar otra cosa. Cada variante decide qué vecinos
 * interesan y qué se hace con un camino que ya pasa por todos los vértices.
 */
export class Buscador extends GrafoEditable {
	limpiar() {
		// Un nivel por vértice del camino: { v, coste, vecinos, probados }.
		this.camino = [];
		// El camino pasa por todos y ha vuelto al principio.
		this.cerrado = false;
		this.avances = 0;
		this.vueltas = 0;
		this.callado = false;
		this.tope = Infinity;
	}

	// ---- La búsqueda ----------------------------------------------------------

	/** Devuelve true si se detiene en un camino que sirve, y false si se acaba sin él. */
	explorar(origen, clave) {
		this.prepararTope(origen);
		this.avanzar(origen);
		this.contarPaso(clave, { origen: this.vertice(origen) });
		while (this.camino.length > 0 && !this.agotado()) {
			if (this.completo()) {
				if (this.aceptar()) {
					return true;
				}
				this.retroceder();
				continue;
			}
			const vecino = this.siguiente();
			if (vecino) {
				this.probar(vecino);
			}
			else {
				this.contarFinal();
				this.retroceder();
			}
		}
		return false;
	}

	/** Un ensayo sin contar nada dice cuánto va a durar, y así se sabe cuánto enseñar. */
	prepararTope(origen) {
		if (this.callado) {
			return;
		}
		const foto = this.fotografiar();
		this.callado = true;
		this.explorar(origen);
		const larga = this.vueltas > VUELTAS_ENTERAS || this.agotado();
		this.restaurar(foto);
		this.tope = larga ? VUELTAS_CONTADAS : Infinity;
	}

	avanzar(v) {
		const ultimo = this.camino.at(-1);
		ultimo?.probados.push(v);
		const coste = ultimo ? ultimo.coste + (this.aristaEntre(ultimo.v, v).peso ?? 0) : 0;
		this.camino.push({ v, coste, vecinos: this.ordenar(this.vecinos(v)).map(n => n.vertice.id), probados: [] });
		this.avances++;
		this.contar('avances');
	}

	/** Quita vértices del final hasta dar con uno que tenga algo más que probar. */
	retroceder() {
		const antes = this.camino.map(n => n.v);
		do {
			this.camino.pop();
		} while (this.camino.length > 0 && !this.siguiente());
		this.vueltas++;
		this.contar('vueltas');
		if (this.camino.length > 0) {
			const quitados = antes.slice(this.camino.length);
			this.contarPaso(this.claveVuelta(), { quitados: enumerar(quitados), actual: this.actual(), mejor: this.mejor?.coste }, {}, { respuesta: this.preguntarVuelta(antes) });
		}
		if (this.vueltas === this.tope) {
			this.callado = true;
		}
	}

	/** Lo que no se ha ido contando se resume en un paso. */
	resumir(clave, datos) {
		if (this.tope !== Infinity) {
			this.callado = false;
			this.contarPaso(clave, { vueltas: this.vueltas - this.tope, ...datos });
		}
	}

	/** Solo las primeras veces: preguntar siempre cansa. */
	preguntarVuelta(antes) {
		const candidatos = antes.slice(0, -1);
		if (this.vueltas > 4 || candidatos.length < 2) {
			return undefined;
		}
		const correcto = this.camino.at(-1).v;
		const opciones = candidatos.filter(v => v !== correcto).slice(-2).concat(correcto).sort();
		return { correcta: opciones.indexOf(correcto), opciones };
	}

	// ---- Antes de buscar ------------------------------------------------------

	/** Lo que se ve de un vistazo ahorra una búsqueda larga. Devuelve true si no hay nada que buscar. */
	descartar(origen, conVuelta) {
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return true;
		}
		if (!this.vertice(origen)) {
			this.paso('grafo.noEsta', { vertice: origen });
			return true;
		}
		if (conVuelta && this.vertices.length < 3) {
			this.paso('pocos', { n: this.vertices.length });
			return true;
		}
		const pobre = conVuelta && this.vertices.find(v => this.vecinos(v.id).length < 2);
		if (pobre) {
			const suyas = this.vecinos(pobre.id);
			this.paso('imposible.grado', { v: pobre, grado: suyas.length }, { error: [pobre, ...suyas.map(n => n.arista)] });
			return true;
		}
		const lejos = this.inalcanzables(origen);
		if (lejos.length > 0) {
			this.paso('imposible.separado', { origen: this.vertice(origen), lejos: enumerar(lejos) }, { error: lejos });
			return true;
		}
		return false;
	}

	inalcanzables(origen) {
		const alcanzados = [origen];
		for (const v of alcanzados) {
			alcanzados.push(...this.vecinos(v).map(n => n.vertice.id).filter(w => !alcanzados.includes(w)));
		}
		return this.vertices.map(v => v.id).filter(v => !alcanzados.includes(v));
	}

	// ---- Consultas ------------------------------------------------------------

	/** El primer vecino del último vértice que está libre, sin probar y merece la pena. */
	siguiente() {
		const nivel = this.camino.at(-1);
		return nivel.vecinos.find(v => this.queda(nivel, v));
	}

	queda(nivel, v) {
		return !nivel.probados.includes(v) && !this.estaAntes(nivel, v) && this.interesa(nivel, v);
	}

	/** ¿Está ya en el camino, sin mirar más allá de ese nivel? */
	estaAntes(nivel, v) {
		return this.camino.slice(0, this.camino.indexOf(nivel) + 1).some(n => n.v === v);
	}

	interesa() {
		return true;
	}

	ordenar(vecinos) {
		return vecinos;
	}

	completo() {
		return this.camino.length === this.vertices.length;
	}

	agotado() {
		return this.avances >= MAX_AVANCES;
	}

	actual() {
		return this.vertice(this.camino.at(-1).v);
	}

	faltan() {
		return this.vertices.map(v => v.id).filter(v => !this.camino.some(n => n.v === v));
	}

	/** Las aristas que unen cada vértice de una lista con el siguiente. */
	aristasDe(ruta) {
		return ruta.slice(1).map((v, i) => this.aristaEntre(ruta[i], v));
	}

	/** Los vértices del camino. Si está cerrado, el primero se repite al final. */
	ruta() {
		const ruta = this.camino.map(n => n.v);
		return this.cerrado ? [...ruta, ruta[0]] : ruta;
	}

	// ---- Contar ---------------------------------------------------------------

	/** Un paso con el camino señalado, más las marcas propias del momento. */
	contarPaso(clave, datos = {}, marcas = {}, extra = {}) {
		if (this.callado) {
			return;
		}
		const vertices = this.camino.map(n => n.v);
		const ultimo = this.camino.at(-1);
		this.paso(clave, datos, {
			visitado: vertices.slice(0, -1),
			activo: vertices.slice(-1),
			solucion: this.aristasDe(this.ruta()),
			descartado: ultimo && !this.completo() ? ultimo.probados.map(v => this.aristaEntre(ultimo.v, v)) : [],
			...marcas
		}, extra);
	}

	contarCallejon() {
		const faltan = this.faltan();
		this.contarPaso('callejon', { actual: this.actual(), n: faltan.length, faltan: enumerar(faltan) }, { activo: [], borrar: [this.actual()], frontera: faltan });
	}

	contarSinCierre(clave) {
		this.contarPaso(clave, { actual: this.actual(), origen: this.vertice(this.camino[0].v) }, { activo: [], borrar: [this.actual()], comparando: [this.camino[0].v] });
	}

	/** El camino terminado: todo él es el resultado. */
	contarResultado(clave, datos) {
		this.contarPaso(clave, datos, { visitado: [], activo: [], solucion: [...this.ruta(), ...this.aristasDe(this.ruta())] });
	}
}

/** Busca un ciclo, o un camino, que pase una sola vez por cada vértice. */
export class Hamiltoniano extends Buscador {
	static ejemplos = GRAFOS;

	limpiar() {
		super.limpiar();
		this.meta = 'ciclo';
	}

	buscar({ origen, meta }) {
		this.limpiar();
		this.meta = meta;
		if (this.descartar(origen, meta === 'ciclo')) {
			return;
		}
		const encontrado = this.explorar(origen, `inicio.${meta}`);
		const datos = { origen: this.vertice(origen), total: this.vueltas, n: this.vertices.length };
		if (encontrado) {
			this.contarExito(datos);
		}
		else if (this.agotado()) {
			this.callado = false;
			this.camino = [];
			this.paso('fin.agotado', datos);
		}
		else {
			this.resumir('deprisa.nada');
			this.contarPaso(`fin.sin.${meta}`, datos);
		}
	}

	contarExito(datos) {
		const fin = this.actual();
		this.resumir('deprisa.llega', { fin });
		this.cerrado = this.meta === 'ciclo';
		this.contarResultado(this.vertices.length === 1 ? 'fin.solo' : `fin.${this.meta}`, { ...datos, fin });
	}

	/** Con todos en el camino solo falta poder volver, si lo que se busca es un ciclo. */
	aceptar() {
		if (this.meta === 'camino' || this.aristaEntre(this.camino.at(-1).v, this.camino[0].v)) {
			return true;
		}
		this.contarSinCierre('noCierra');
		return false;
	}

	probar(vecino) {
		const actual = this.actual();
		const clave = this.camino.at(-1).probados.length > 0 ? 'avanza.otro' : 'avanza';
		this.avanzar(vecino);
		this.contarPaso(clave, { actual, vecino: this.vertice(vecino) });
	}

	contarFinal() {
		this.contarCallejon();
	}

	claveVuelta() {
		return 'vuelve';
	}

	describir() {
		if (this.camino.length === 0) {
			return super.describir();
		}
		return `${this.cerrado ? 'Ciclo' : 'Camino'}: ${this.ruta().join(', ')}. Sin visitar: ${this.faltan().join(', ') || 'ninguno'}.`;
	}
}
