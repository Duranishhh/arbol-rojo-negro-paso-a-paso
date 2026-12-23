import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Lo que cabe según los grados. El número es la opción correcta de la pregunta. */
const VEREDICTOS = { circuito: 0, camino: 1, nada: 2 };

/**
 * Lo común a los dos algoritmos: comprobar si hay recorrido y elegir la salida.
 * Cada uno pone su manera de construirlo en construir().
 */
class Euleriano extends GrafoEditable {
	static ejemplos = GRAFOS;

	limpiar() {
		// Mientras se comprueban: { vértice: { grado, entran, salen } }.
		this.grados = null;
		// Identificadores de las aristas ya cruzadas.
		this.usadas = [];
		// Qué puesto ocupa cada arista en el recorrido, según se va sabiendo.
		this.numero = {};
		// Cada parada recuerda la arista por la que se llegó a ella.
		this.pila = [];
		this.recorrido = [];
	}

	// ---- Editar ---------------------------------------------------------------

	/** Sin flechas también caben dos aristas entre los mismos vértices, como dos puentes. */
	conectar({ de, a }) {
		const primera = !this.dirigido && this.aristaEntre(de, a);
		if (!primera || this.companera(primera)) {
			super.conectar({ de, a });
			return;
		}
		this.limpiar();
		const segunda = { id: `${primera.a}>${primera.de}`, de: primera.a, a: primera.de };
		this.aristas.push(segunda);
		this.paso('grafo.segunda', { de: this.vertice(de), a: this.vertice(a) }, { nuevo: [segunda], activo: [de, a] });
	}

	/** La compañera de una arista: la que une a los mismos dos vértices. */
	companera(primera) {
		return this.aristas.find(e => e.de === primera.a && e.a === primera.de);
	}

	// ---- Operaciones ----------------------------------------------------------

	comprobar() {
		this.limpiar();
		this.buscarVeredicto();
	}

	recorrer({ origen }) {
		this.limpiar();
		if (this.vertices.length > 0 && !this.vertice(origen)) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		const veredicto = this.buscarVeredicto();
		if (!veredicto) {
			return;
		}
		const inicio = this.elegirSalida(origen, veredicto);
		this.grados = null;
		this.construir(inicio);
		const final = this.recorrido.at(-1).v;
		this.paso(`fin.${veredicto.tipo}`, { inicio: this.vertice(inicio), final: this.vertice(final), n: this.aristas.length }, {
			solucion: this.usadas, encontrado: [...new Set([inicio, final])]
		});
	}

	// ---- ¿Hay recorrido? ------------------------------------------------------

	/** Devuelve { tipo, salidas } o null si no se puede. */
	buscarVeredicto() {
		if (this.aristas.length === 0) {
			this.paso(this.vertices.length === 0 ? 'vacio' : 'sinAristas');
			return null;
		}
		this.grados = this.contarGrados();
		this.paso(this.dirigido ? 'flechas' : 'grados');
		const veredicto = this.dirigido ? this.mirarFlechas() : this.mirarGrados();
		return veredicto && this.mirarPiezas(veredicto) ? veredicto : null;
	}

	contarGrados() {
		const grados = Object.fromEntries(this.vertices.map(v => [v.id, { grado: 0, entran: 0, salen: 0 }]));
		for (const { de, a } of this.aristas) {
			grados[de].salen++;
			grados[de].grado++;
			grados[a].entran++;
			grados[a].grado++;
		}
		return grados;
	}

	mirarGrados() {
		const impares = this.vertices.filter(v => this.grados[v.id].grado % 2 === 1);
		if (impares.length === 0) {
			this.paso('grados.pares', {}, {}, { respuesta: VEREDICTOS.circuito });
			return { tipo: 'circuito', salidas: this.conAristas() };
		}
		if (impares.length === 2) {
			const [p, q] = impares;
			this.paso('grados.dos', { p, q }, { comparando: impares }, { respuesta: VEREDICTOS.camino });
			return { tipo: 'camino', salidas: [p.id, q.id] };
		}
		this.paso('grados.impares', { n: impares.length, cuales: nombrar(impares) }, { error: impares }, { respuesta: VEREDICTOS.nada });
		return null;
	}

	mirarFlechas() {
		const sobra = v => this.grados[v.id].salen - this.grados[v.id].entran;
		const desiguales = this.vertices.filter(v => sobra(v) !== 0);
		if (desiguales.length === 0) {
			this.paso('flechas.iguales', {}, {}, { respuesta: VEREDICTOS.circuito });
			return { tipo: 'circuito', salidas: this.conAristas() };
		}
		// Las sobras suman cero: si son dos y una vale 1, la otra vale −1.
		if (desiguales.length === 2 && Math.abs(sobra(desiguales[0])) === 1) {
			const [p, q] = desiguales.sort((v, w) => sobra(w) - sobra(v));
			this.paso('flechas.dos', { p, q }, { comparando: [p, q] }, { respuesta: VEREDICTOS.camino });
			return { tipo: 'camino', salidas: [p.id] };
		}
		this.paso('flechas.mal', { cuales: nombrar(desiguales) }, { error: desiguales }, { respuesta: VEREDICTOS.nada });
		return null;
	}

	/** Los grados no bastan: todas las aristas tienen que estar en la misma pieza. */
	mirarPiezas({ tipo }) {
		const [primero] = this.conAristas();
		const cerca = this.alcanzables(primero);
		const lejos = this.conAristas().filter(id => !cerca.includes(id));
		const sueltos = this.vertices.map(v => v.id).filter(id => this.grados[id].grado === 0);
		const v = this.vertice(primero);
		if (lejos.length > 0) {
			this.paso('piezas.separadas', { v, lejos: enumerar(lejos) }, { visitado: cerca, error: lejos }, { respuesta: 1 });
			return false;
		}
		if (sueltos.length > 0) {
			this.paso('piezas.sueltos', { tipo, sueltos: enumerar(sueltos), n: sueltos.length }, { visitado: cerca, descartado: sueltos }, { respuesta: 0 });
			return true;
		}
		this.paso('piezas.una', { tipo }, { visitado: cerca });
		return true;
	}

	/** Se respeta la salida pedida si vale. Si no, se explica por qué se cambia. */
	elegirSalida(origen, { tipo, salidas }) {
		if (salidas.includes(origen)) {
			return origen;
		}
		const [inicio] = salidas;
		const clave = tipo === 'circuito' ? 'salida.suelta' : this.dirigido ? 'salida.flecha' : 'salida.par';
		this.paso(clave, { origen: this.vertice(origen), inicio: this.vertice(inicio) }, { descartado: [origen], activo: [inicio] });
		return inicio;
	}

	// ---- Consultas ------------------------------------------------------------

	conAristas() {
		return this.vertices.map(v => v.id).filter(id => this.aristas.some(e => e.de === id || e.a === id));
	}

	/** Las aristas sin usar por las que se puede salir de un vértice: [{ vertice, arista }] */
	libres(id) {
		return this.vecinos(id).filter(n => !this.usadas.includes(n.arista.id));
	}

	quedan() {
		return this.aristas.length - this.usadas.length;
	}

	/**
	 * A quién se llega desde un vértice por aristas sin usar, sin contar una de
	 * ellas si se pide. El sentido de las flechas no importa: solo si hay unión.
	 */
	alcanzables(desde, sin, alMirar) {
		const libres = this.aristas.filter(e => e.id !== sin && !this.usadas.includes(e.id));
		const vistos = [desde];
		for (const v of vistos) {
			for (const { de, a } of libres.filter(e => e.de === v || e.a === v)) {
				alMirar?.();
				const otro = de === v ? a : de;
				if (!vistos.includes(otro)) {
					vistos.push(otro);
				}
			}
		}
		return vistos;
	}

	describir() {
		if (this.recorrido.length + this.pila.length === 0) {
			return super.describir();
		}
		const letras = paradas => paradas.map(p => p.v).join(', ') || 'nada';
		const pila = this.pila.length > 0 ? `Pila, de la base a la cima: ${letras(this.pila)}. ` : '';
		return `${pila}Recorrido: ${letras(this.recorrido)}. Aristas sin usar: ${this.quedan()}.`;
	}
}

/**
 * Avanzar mientras se pueda. Al atascarse se retrocede, y si por el camino
 * aparecen aristas sin usar, el rodeo queda intercalado en su sitio.
 */
export class Hierholzer extends Euleriano {
	construir(inicio) {
		this.apilar(inicio, null);
		this.contarPaso('pila.empieza', { v: this.vertice(inicio) });
		let retrocede = false;
		while (this.quedan() > 0) {
			const [salida] = this.libres(this.pila.at(-1).v);
			if (salida) {
				this.avanzar(salida, retrocede);
			}
			else {
				this.sacar(retrocede);
			}
			retrocede = !salida;
		}
		this.vaciarPila();
	}

	avanzar({ vertice: destino, arista }, retrocede) {
		const v = this.vertice(this.pila.at(-1).v);
		this.usadas.push(arista.id);
		this.apilar(destino.id, arista.id);
		this.contar('aristas');
		this.contarPaso(retrocede ? 'pila.rodeo' : 'pila.avanza', { v, destino }, { activo: [destino, this.pila.at(-1), arista] }, retrocede ? { respuesta: 1 } : {});
	}

	/** La cima no tiene salida: ocupa el último hueco libre del recorrido. */
	sacar(retrocede) {
		const v = this.vertice(this.pila.at(-1).v);
		const u = this.vertice(this.pila.at(-2).v);
		const respuesta = retrocede ? 0 : this.preguntarAtasco(u);
		const parada = this.pasarAlRecorrido();
		this.contarPaso(retrocede ? 'pila.saca' : 'pila.atasco', { v, u, n: this.quedan(), puesto: this.numero[parada.arista] }, { nuevo: [parada] }, { respuesta });
	}

	/** Ya no puede haber más rodeos: sacarlos de uno en uno sería repetir lo mismo. */
	vaciarPila() {
		while (this.pila.length > 0) {
			this.pasarAlRecorrido();
		}
		this.contarPaso('pila.vacia');
	}

	apilar(v, arista) {
		this.pila.push({ ...this.dato(v), arista });
	}

	pasarAlRecorrido() {
		const parada = this.pila.pop();
		if (parada.arista) {
			this.numero[parada.arista] = this.aristas.length - this.recorrido.length;
		}
		this.recorrido.unshift(parada);
		return parada;
	}

	preguntarAtasco(u) {
		const otro = this.conAristas().find(id => id !== u.id && this.libres(id).length > 0);
		const opciones = [`Retroceder a ${u.id}`, `Saltar a ${otro}`, 'Dar el recorrido por terminado'];
		// La correcta no cae siempre en el mismo sitio.
		const giro = this.pila.length % 3;
		return { correcta: (3 - giro) % 3, opciones: [...opciones.slice(giro), ...opciones.slice(0, giro)] };
	}

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const cima = this.pila.at(-1);
		this.paso(clave, datos, {
			frontera: this.pila.map(p => p.arista).filter(Boolean),
			solucion: this.recorrido.map(p => p.arista).filter(Boolean),
			activo: cima ? [cima.v, cima] : [],
			...marcas
		}, extra);
	}
}

/** Un solo trazo, sin volver atrás: antes de cruzar se mira si la arista es un puente. */
export class Fleury extends Euleriano {
	construir(inicio) {
		this.recorrido.push({ ...this.dato(inicio), arista: null });
		this.contarPaso('trazo.empieza', { v: this.vertice(inicio) });
		while (this.quedan() > 0) {
			this.elegirArista(this.vertice(this.recorrido.at(-1).v));
		}
	}

	elegirArista(v) {
		const salidas = this.libres(v.id);
		if (salidas.length === 1) {
			this.cruzar('trazo.unica', v, salidas[0]);
			return;
		}
		// Solo merece pregunta si entre las que se pueden elegir hay un puente.
		const pregunta = salidas.some(s => this.esPuente(v.id, s));
		// De un vértice con varias salidas nunca hay más de un puente: a la segunda se acierta.
		const alMirar = () => this.contar('miradas');
		if (this.esPuente(v.id, salidas[0], alMirar)) {
			const [{ vertice: destino, arista }] = salidas;
			this.contarPaso('trazo.puente', { v, destino }, { descartado: [arista], comparando: [destino] }, { respuesta: 1 });
			this.esPuente(v.id, salidas[1], alMirar);
			this.cruzar('trazo.cruza', v, salidas[1]);
			return;
		}
		this.cruzar('trazo.cruza', v, salidas[0], pregunta ? { respuesta: 0 } : {});
	}

	/** Lo es si, sin ella, desde el otro extremo ya no se puede volver. */
	esPuente(v, { vertice: destino, arista }, alMirar) {
		return !this.alcanzables(destino.id, arista.id, alMirar).includes(v);
	}

	cruzar(clave, v, { vertice: destino, arista }, extra) {
		this.usadas.push(arista.id);
		this.numero[arista.id] = this.usadas.length;
		this.recorrido.push({ ...this.dato(destino.id), arista: arista.id });
		this.contar('aristas');
		this.contarPaso(clave, { v, destino }, {}, extra);
	}

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		const aqui = this.recorrido.at(-1);
		this.paso(clave, datos, { solucion: this.usadas, activo: [aqui.v, aqui], ...marcas }, extra);
	}
}

const nombrar = vertices => enumerar(vertices.map(v => v.id));
