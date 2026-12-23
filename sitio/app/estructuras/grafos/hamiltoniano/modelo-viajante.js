import { Buscador } from './modelo.js';
import { CIUDADES } from './grafos.js';
import { enumerar } from '../../../nucleo/textos.js';

/** Desde qué parte de la mejor ruta tiene interés preguntar si se sigue. */
const CERCA_DEL_LIMITE = 0.6;

/** El viajante: pasar por todas las ciudades y volver, gastando lo menos posible. */
export class Viajante extends Buscador {
	static ejemplos = CIUDADES;
	static conPeso = true;

	limpiar() {
		super.limpiar();
		// La ruta más barata que se conoce: { ruta, coste }.
		this.mejor = null;
	}

	// ---- Operaciones ----------------------------------------------------------

	vecinoCercano({ origen }) {
		this.limpiar();
		if (!this.descartar(origen, true) && this.irAlMasCercano(origen)) {
			this.cerrado = true;
			const inicio = this.vertice(origen);
			this.contarResultado('cerca.vuelve', { origen: inicio, actual: this.actual(), peso: this.pesoDeVuelta(), coste: this.costeCerrado() });
		}
	}

	mejorRuta({ origen }) {
		this.limpiar();
		if (this.descartar(origen, true)) {
			return;
		}
		const referencia = this.tomarReferencia(origen);
		this.explorar(origen, 'ruta.inicio');
		this.contarDesenlace(referencia);
	}

	// ---- El vecino más cercano ------------------------------------------------

	/** Siempre a la más cercana, sin rectificar nunca. Devuelve true si se puede cerrar la ruta. */
	irAlMasCercano(origen) {
		this.avanzar(origen);
		this.contarPaso('cerca.inicio', { origen: this.vertice(origen) });
		while (!this.completo()) {
			const vecino = this.siguiente();
			if (!vecino) {
				const faltan = this.faltan();
				this.contarPaso('cerca.atascado', { actual: this.actual(), n: faltan.length, faltan: enumerar(faltan) }, { frontera: faltan });
				return false;
			}
			this.irA(vecino);
		}
		if (!this.pesoDeVuelta()) {
			this.contarSinCierre('cerca.noVuelve');
			return false;
		}
		return true;
	}

	irA(vecino) {
		const nivel = this.camino.at(-1);
		const actual = this.actual();
		const libres = nivel.vecinos.filter(v => this.queda(nivel, v));
		const iguales = libres.filter(v => this.peso(nivel.v, v) === this.peso(nivel.v, vecino));
		const clave = libres.length === 1 ? 'cerca.unica' : iguales.length > 1 ? 'cerca.empate' : 'cerca.va';
		const opciones = libres.slice(0, 3).sort();
		const respuesta = clave === 'cerca.va' ? { correcta: opciones.indexOf(vecino), opciones } : undefined;
		this.avanzar(vecino);
		this.contarPaso(clave, { actual, vecino: this.vertice(vecino), iguales: enumerar(iguales), peso: this.peso(actual.id, vecino), coste: this.camino.at(-1).coste }, {}, { respuesta });
	}

	/** Una primera ruta, aunque sea mala, permite abandonar antes las que no la mejoran. */
	tomarReferencia(origen) {
		const cuenta = { ...this.cuenta };
		this.callado = true;
		if (this.irAlMasCercano(origen)) {
			this.guardarMejor();
		}
		this.callado = false;
		this.camino = [];
		this.avances = 0;
		this.cuenta = cuenta;
		this.contarMejor(this.mejor ? 'ruta.referencia' : 'ruta.sinReferencia', { origen: this.vertice(origen), coste: this.mejor?.coste });
		return this.mejor?.coste;
	}

	// ---- La búsqueda con poda -------------------------------------------------

	probar(vecino) {
		const actual = this.actual();
		const respuesta = this.preguntarSiSigue(vecino);
		this.avanzar(vecino);
		const coste = this.camino.at(-1).coste;
		const datos = { actual, vecino: this.vertice(vecino), coste, seria: coste, llevamos: coste - this.peso(actual.id, vecino), peso: this.peso(actual.id, vecino), mejor: this.mejor?.coste };
		this.contarPaso(this.mejor ? 'ruta.avanza' : 'ruta.avanzaLibre', datos, {}, { respuesta });
	}

	preguntarSiSigue(vecino) {
		const cerca = this.mejor && this.costeHasta(this.camino.at(-1), vecino) >= CERCA_DEL_LIMITE * this.mejor.coste;
		return cerca && this.vueltas < 4 ? 0 : undefined;
	}

	/** No se puede o no compensa seguir. */
	contarFinal() {
		const nivel = this.camino.at(-1);
		const libre = nivel.vecinos.find(v => !this.estaAntes(nivel, v));
		if (!libre) {
			this.contarCallejon();
			return;
		}
		const peso = this.peso(nivel.v, libre);
		const datos = { actual: this.actual(), vecino: this.vertice(libre), llevamos: nivel.coste, peso, seria: nivel.coste + peso, mejor: this.mejor.coste };
		this.contarPaso('ruta.poda', datos, { activo: [], borrar: [this.actual()], comparando: [libre, this.aristaEntre(nivel.v, libre)] }, { respuesta: this.vueltas < 4 ? 1 : undefined });
	}

	/** Una ruta entera se apunta si gana a la mejor. Nunca se para aquí: puede haber otra más barata. */
	aceptar() {
		const peso = this.pesoDeVuelta();
		if (!peso) {
			this.contarSinCierre('ruta.noVuelve');
			return false;
		}
		const [coste, antes] = [this.costeCerrado(), this.mejor?.coste];
		const datos = { actual: this.actual(), origen: this.vertice(this.camino[0].v), peso, coste, antes };
		this.cerrado = true;
		if (antes === undefined || coste < antes) {
			this.guardarMejor();
			this.contarPaso(antes === undefined ? 'ruta.primera' : 'ruta.gana', datos);
		}
		else {
			this.contarPaso('ruta.pierde', datos);
		}
		this.cerrado = false;
		return false;
	}

	contarDesenlace(referencia) {
		const coste = this.mejor?.coste;
		if (this.agotado()) {
			this.callado = false;
			this.camino = [];
			this.contarMejor(this.mejor ? 'fin.agotadoRuta' : 'fin.agotado', { coste, total: this.vueltas, n: this.vertices.length });
			return;
		}
		if (!this.mejor) {
			this.resumir('deprisa.nada');
			this.contarPaso('fin.sinRuta');
			return;
		}
		this.resumir('deprisa.ruta', { coste });
		const clave = referencia === undefined ? 'fin.ruta' : coste < referencia ? 'fin.mejora' : 'fin.igual';
		this.contarMejor(clave, { coste, referencia, ruta: this.mejor.ruta.join(', ') });
	}

	claveVuelta() {
		return this.mejor ? 'ruta.vuelve' : 'vuelve';
	}

	/** Sin camino en marcha, en el dibujo se señala la mejor ruta. */
	contarMejor(clave, datos) {
		const ruta = this.mejor?.ruta || [];
		this.contarPaso(clave, datos, { solucion: [...ruta.slice(1), ...this.aristasDe(ruta)] });
	}

	// ---- Consultas ------------------------------------------------------------

	/** De la más cercana a la más lejana; si empatan, por orden alfabético. */
	ordenar(vecinos) {
		return vecinos.sort((p, q) => p.arista.peso - q.arista.peso);
	}

	/** Como los pesos solo suman, lo que ya cuesta tanto como la mejor ruta no puede ganarla. */
	interesa(nivel, v) {
		return !this.mejor || this.costeHasta(nivel, v) < this.mejor.coste;
	}

	costeHasta(nivel, v) {
		return nivel.coste + this.peso(nivel.v, v);
	}

	peso(v, w) {
		return this.aristaEntre(v, w)?.peso;
	}

	pesoDeVuelta() {
		return this.peso(this.camino.at(-1).v, this.camino[0].v);
	}

	costeCerrado() {
		return this.camino.at(-1).coste + this.pesoDeVuelta();
	}

	guardarMejor() {
		const ruta = this.camino.map(n => n.v);
		this.mejor = { ruta: [...ruta, ruta[0]], coste: this.costeCerrado() };
	}

	describir() {
		const partes = [];
		if (this.camino.length > 0) {
			partes.push(`Camino: ${this.ruta().join(', ')}. Cuesta ${this.cerrado ? this.costeCerrado() : this.camino.at(-1).coste}.`);
		}
		if (this.mejor) {
			partes.push(`Mejor ruta conocida: ${this.mejor.ruta.join(', ')}. Cuesta ${this.mejor.coste}.`);
		}
		return partes.join(' ') || super.describir();
	}
}
