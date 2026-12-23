import { GrafoEditable } from '../../_comun/grafo.js';
import { REDES } from './redes.js';
import { enumerar as enFrase } from '../../../nucleo/textos.js';

/**
 * Método de Ford y Fulkerson: mientras quede un camino de la fuente al sumidero por
 * el que quepa algo, se empuja por él todo lo que cabe. Las clases que heredan de
 * esta deciden cómo se busca ese camino, con buscar() y presentar().
 *
 * Un camino es una lista de tramos { arista, de, a, vuelta }. En los de vuelta se
 * recorre la arista al revés: no se manda nada, se devuelve lo que pasaba por ella.
 */
export class FlujoMaximo extends GrafoEditable {
	static ejemplos = REDES;
	static conPeso = true;

	crear({ ejemplo } = {}) {
		super.crear({ ejemplo, dirigido: true });
		this.fuente = 'F';
		this.sumidero = 'S';
	}

	limpiar() {
		// Lo que pasa por cada arista, por su id. La que no aparece no lleva nada.
		this.flujo = {};
		// Los caminos ya usados: { id, ruta, tramos, cuanto }.
		this.caminos = [];
		this.olvidarCorte();
		this.olvidarBusqueda();
	}

	/** El corte solo se conoce al final: a quién se llega aún y qué aristas salen de ahí. */
	olvidarCorte() {
		this.lado = [];
		this.corte = [];
	}

	olvidarBusqueda() {
		this.camino = [];
		// Si ya se ha empujado por el camino que se ve.
		this.empujado = false;
		// Vértices a los que ha llegado la búsqueda y, de ellos, los que no llevaban a nada.
		this.alcanzados = [];
		this.muertos = [];
	}

	// ---- Operaciones ----------------------------------------------------------

	calcular() {
		this.limpiar();
		if (!this.empezar()) {
			return;
		}
		// La primera búsqueda se cuenta entera; las demás, de una vez.
		let detalle = true;
		while (this.siguiente(detalle)) {
			detalle = false;
			this.abreviar();
		}
		this.mostrarCorte(detalle);
	}

	/** Sigue desde donde se quedó, con un solo camino y su búsqueda paso a paso. */
	unCamino() {
		this.olvidarCorte();
		this.olvidarBusqueda();
		if (this.empezar() && !this.siguiente(true)) {
			this.mostrarCorte(true);
		}
	}

	elegirExtremos({ fuente, sumidero }) {
		this.limpiar();
		const [f, s] = [this.vertice(fuente), this.vertice(sumidero)];
		if (!f || !s) {
			this.paso('grafo.noEsta', { vertice: f ? sumidero : fuente });
			return;
		}
		if (f === s) {
			this.paso('extremos.iguales', { v: f }, { activo: [f] });
			return;
		}
		this.fuente = fuente;
		this.sumidero = sumidero;
		this.paso('extremos.listos', { fuente: f, sumidero: s }, { activo: [f, s] });
	}

	quitarVertice({ vertice }) {
		super.quitarVertice({ vertice });
		this.fuente = this.vertice(this.fuente) ? this.fuente : null;
		this.sumidero = this.vertice(this.sumidero) ? this.sumidero : null;
	}

	// ---- El método ------------------------------------------------------------

	empezar() {
		if (!this.tieneExtremos()) {
			this.paso('extremos.faltan', { que: this.fuente === null ? 'la fuente' : 'el sumidero' });
			return false;
		}
		if (this.caminos.length === 0) {
			this.contarPaso('inicio', this.extremos(), { activo: [this.fuente, this.sumidero] });
		}
		return true;
	}

	/** Busca un camino y empuja por él. Devuelve false si ya no queda ninguno. */
	siguiente(conDetalle) {
		this.olvidarBusqueda();
		this.contar('busquedas');
		if (!this.buscar(conDetalle)) {
			return false;
		}
		this.presentar(conDetalle);
		this.empujar();
		return true;
	}

	/** Para no repetir lo mismo mil veces. Solo le hace falta a la búsqueda en profundidad. */
	abreviar() {}

	empujar() {
		this.muertos = [];
		const cuanto = this.contarCuello();
		this.mover(cuanto);
		this.empujado = true;
		this.caminos.push({ id: this.id('c'), ruta: this.ruta(), tramos: this.camino.length, cuanto });
		const [deIda, deVuelta] = [false, true].map(vuelta => this.camino.filter(t => t.vuelta === vuelta));
		const llenas = deIda.filter(t => this.cabe(t) === 0);
		// Las que se llenan no llevan marca: ya se ve su color.
		const marcas = { activo: this.camino.filter(t => !llenas.includes(t)).map(idDeTramo), nuevo: [this.caminos.at(-1)] };
		const datos = { ...this.extremos(), cuanto, total: this.total(), cuantas: (deVuelta.length > 0 ? deVuelta : llenas).length, llenas: nombrar(llenas), deVuelta: nombrar(deVuelta.map(alDerecho)) };
		this.contarPaso(deVuelta.length > 0 ? 'empujar.vuelta' : 'empujar', datos, marcas);
	}

	/** Por el camino cabe lo que deje su tramo más estrecho. */
	contarCuello() {
		const cabe = this.camino.map(t => this.cabe(t));
		const cuanto = Math.min(...cabe);
		const estrechos = this.camino.filter((_, i) => cabe[i] === cuanto);
		const clave = estrechos.length === 1 ? 'cuello' : estrechos.length === cabe.length ? 'cuello.igual' : 'cuello.empate';
		this.contarPaso(clave, { camino: this.ruta(), cuanto, tramos: nombrar(estrechos) },
			{ comparando: estrechos.flatMap(t => [idDeTramo(t), enTira(t)]) }, preguntarCuanto(cabe, cuanto));
		return cuanto;
	}

	mover(cuanto) {
		this.contar('caminos');
		for (const { arista, vuelta } of this.camino) {
			this.flujo[arista] = this.flujoDe(arista) + (vuelta ? -cuanto : cuanto);
		}
	}

	/** Un paso por cada arista que el camino recorre al revés. */
	contarVueltas() {
		for (const tramo of this.camino.filter(t => t.vuelta)) {
			this.contarPaso('vuelta', { de: this.vertice(tramo.de), a: this.vertice(tramo.a), arista: nombrar([alDerecho(tramo)]), cabe: this.cabe(tramo) },
				{ comparando: [idDeTramo(tramo), enTira(tramo)] });
		}
	}

	/** Lo que la búsqueda ya no pudo pasar es justo el corte más estrecho de la red. */
	mostrarCorte(conDetalle) {
		this.camino = [];
		this.muertos = [];
		this.lado = [...this.alcanzados];
		const datos = { ...this.extremos(), lado: enumerar(this.lado.filter(v => v !== this.fuente)), total: this.total() };
		const aislada = this.lado.length === 1;
		// Si se acaba de ver la búsqueda entera, la respuesta ya se sabe.
		this.contarPaso(aislada ? 'sinCamino.aislada' : 'sinCamino', datos, {}, conDetalle ? {} : { respuesta: 1 });
		const salen = this.aristas.filter(e => this.lado.includes(e.de) && !this.lado.includes(e.a));
		this.corte = salen.map(e => e.id);
		this.contarPaso(salen.length > 0 ? 'corte' : 'corte.nada', { ...datos, cuantas: salen.length, aristas: nombrar(salen) }, { solucion: this.corte });
	}

	// ---- Consultas ------------------------------------------------------------

	arista(id) {
		return this.aristas.find(e => e.id === id);
	}

	flujoDe(id) {
		return this.flujo[id] || 0;
	}

	/** De ida, el sitio que queda; de vuelta, lo que se puede devolver. */
	cabe({ arista, vuelta }) {
		return vuelta ? this.flujoDe(arista) : this.arista(arista).peso - this.flujoDe(arista);
	}

	/** Los tramos por los que aún se puede mover algo desde un vértice, por orden alfabético. */
	salidas(v) {
		const tramos = this.aristas.flatMap(e => [
			...(e.de === v ? [{ arista: e.id, de: v, a: e.a, vuelta: false }] : []),
			...(e.a === v ? [{ arista: e.id, de: v, a: e.de, vuelta: true }] : [])
		]);
		return tramos.filter(t => this.cabe(t) > 0).sort((p, q) => (p.a === q.a ? p.vuelta - q.vuelta : p.a < q.a ? -1 : 1));
	}

	/** Lo que sale de la fuente, descontando lo que vuelva a entrar en ella. */
	total() {
		return this.sobra(this.fuente);
	}

	/** Lo que sale de un vértice menos lo que le entra. */
	sobra(v) {
		return this.aristas.reduce((suma, e) => suma + (e.de === v ? this.flujoDe(e.id) : 0) - (e.a === v ? this.flujoDe(e.id) : 0), 0);
	}

	tieneExtremos() {
		return Boolean(this.vertice(this.fuente) && this.vertice(this.sumidero));
	}

	extremos() {
		return { fuente: this.vertice(this.fuente), sumidero: this.vertice(this.sumidero) };
	}

	/** «F→A→S» */
	ruta() {
		return escribirRuta([this.camino[0].de, ...this.camino.map(t => t.a)]);
	}

	/** Un paso con el camino y los callejones sin salida, más las marcas propias del momento. */
	contarPaso(clave, datos, marcas = {}, extra = {}) {
		this.paso(clave, datos, { descartado: this.muertos, activo: this.marcasDelCamino(), ...marcas }, extra);
	}

	marcasDelCamino() {
		return this.camino.map(idDeTramo);
	}

	describir() {
		if (this.vertices.length === 0) {
			return super.describir();
		}
		const aristas = this.aristas.map(e => `${nombrar([e])} lleva ${this.flujoDe(e.id)} de ${e.peso}`);
		const total = this.tieneExtremos() ? `Fuente ${this.fuente}, sumidero ${this.sumidero}. Flujo total: ${this.total()}.` : 'Falta elegir la fuente o el sumidero.';
		return `Red con capacidades: ${aristas.join('; ') || 'sin aristas'}. ${total}`;
	}
}

// ---- Nombres --------------------------------------------------------------------

/** El tramo en el dibujo: la propia arista o, si va al revés, otra flecha a su lado. */
export const idDeTramo = t => (t.vuelta ? `${t.arista}.vuelta` : t.arista);
/** El mismo tramo en la tira que se dibuja debajo. */
export const enTira = t => `tira.${idDeTramo(t)}`;

const MAX_NOMBRES = 6;

const escribirRuta = vertices => vertices.join('→');
/** «A→B, B→C». Si son muchas, solo las primeras. */
export function nombrar(tramos) {
	const nombres = tramos.map(t => escribirRuta([t.de, t.a]));
	return nombres.length <= MAX_NOMBRES ? nombres.join(', ') : `${nombres.slice(0, MAX_NOMBRES - 1).join(', ')} y otras ${nombres.length - MAX_NOMBRES + 1}`;
}
/** «A, B y C», por orden alfabético. */
export const enumerar = vertices => enFrase([...vertices].sort());
/** El tramo de vuelta, escrito como la arista que es. */
const alDerecho = t => (t.vuelta ? { de: t.a, a: t.de } : t);

/** Se ofrece lo que cabe en cada tramo. Si en todos cabe igual, la trampa es sumarlos. */
function preguntarCuanto(cabe, cuanto) {
	const distintos = [...new Set(cabe)];
	if (cabe.length === 1) {
		return {};
	}
	const otros = distintos.length > 1 ? distintos.filter(n => n !== cuanto).slice(0, 3) : [cuanto * cabe.length];
	const opciones = [...distintos, ...otros].filter((n, i, todos) => (n === cuanto || otros.includes(n)) && todos.indexOf(n) === i);
	return { respuesta: { correcta: opciones.indexOf(cuanto), opciones: opciones.map(String) } };
}
