import { mostrar } from '../../../nucleo/textos.js';
import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';

/** Pasadas que se cuentan arista a arista. A partir de ahí, de una vez. */
const PASADAS_DESPACIO = 2;
/** Aristas que se nombran en una frase. Si son más, basta con verlas señaladas. */
const CABEN_EN_UNA_FRASE = 3;

export const enLista = e => `lista.${e.id}`;
const nombrar = e => ({ texto: `${e.de} → ${e.a}`, id: e.id });
const senalar = aristas => aristas.flatMap(e => [e, enLista(e)]);
const escribirCamino = vertices => vertices.join(' → ');
const conSigno = peso => `${peso < 0 ? '−' : '+'} ${Math.abs(peso)}`;

export class BellmanFord extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo = 'rebajas', orden = 'normal' } = {}) {
		super.crear({ ejemplo, dirigido: true });
		if (orden === 'reves') {
			this.aristas.reverse();
		}
	}

	limpiar() {
		this.origen = null;
		// La tabla: por cada vértice, su mejor distancia conocida y de quién se viene.
		this.distancia = {};
		this.previo = {};
		this.pasada = 0;
		// Lo que ha ocurrido en la pasada en curso.
		this.revisadas = [];
		this.bajan = [];
		// La suma que se acaba de hacer: { vertice, arista, total, texto }.
		this.cuentaHecha = null;
		// Los vértices por los que se vuelve atrás buscando el ciclo, y el ciclo.
		this.rastro = [];
		this.ciclo = [];
		// Vértices cuya distancia baja sin fin por culpa del ciclo.
		this.sinFin = [];
		this.camino = [];
		// La tabla solo sirve para leer caminos si el algoritmo llegó al final.
		this.completo = false;
	}

	/** Sin repetir vértices, un camino no puede tener más aristas que estas. */
	get pasadasSuficientes() {
		return this.vertices.length - 1;
	}

	// ---- Operaciones ----------------------------------------------------------

	recorrer({ origen }) {
		this.limpiar();
		const salida = this.vertice(origen);
		if (!salida) {
			this.paso('grafo.noEsta', { vertice: origen });
			return;
		}
		this.origen = origen;
		this.distancia[origen] = this.dato(0);
		if (this.vertices.length === 1) {
			this.completo = true;
			this.paso('fin.solo', { origen: salida }, { nuevo: [salida, this.distancia[origen]] });
			return;
		}
		this.paso('inicio', { origen: salida }, { nuevo: [salida, this.distancia[origen]] });
		if (this.aristas.length === 0) {
			this.completo = true;
			this.paso('fin.sinAristas', { origen: salida });
			return;
		}
		if (this.repasarHastaQueNadieBaje()) {
			this.terminar();
			return;
		}
		if (this.comprobar()) {
			this.terminar();
		}
	}

	/** Lee un camino en la tabla que dejó recorrer, sin volver a calcular nada. */
	leerCamino({ destino }) {
		this.camino = [];
		const meta = this.vertice(destino);
		if (!meta) {
			this.paso('grafo.noEsta', { vertice: destino });
			return;
		}
		if (!this.completo) {
			this.limpiar();
			this.paso('leer.sinTabla', { destino: meta });
			return;
		}
		const origen = this.vertice(this.origen);
		if (!(destino in this.distancia)) {
			this.paso('leer.infinita', { origen, destino: meta }, { descartado: [meta, `dist.${destino}`] });
			return;
		}
		if (this.sinFin.includes(destino)) {
			this.paso('leer.sinFin', { destino: meta }, { error: [meta, `dist.${destino}`] });
			return;
		}
		this.leerHaciaAtras(origen, meta);
	}

	// ---- Las pasadas ----------------------------------------------------------

	/** Devuelve true si alguna pasada no cambió nada, y entonces ya se ha acabado. */
	repasarHastaQueNadieBaje() {
		this.empezarPasada();
		this.paso('pasada.primera', { vertices: this.vertices.length, maximo: this.pasadasSuficientes });
		while (true) {
			this.darPasada();
			if (this.bajan.length === 0) {
				this.paso('pasada.quieta', { pasada: this.pasada }, {}, { respuesta: 1 });
				return true;
			}
			if (this.pasada === this.pasadasSuficientes) {
				return false;
			}
			this.pasarALaSiguiente();
		}
	}

	empezarPasada() {
		this.pasada++;
		this.contar('pasadas');
		this.revisadas = [];
		this.bajan = [];
		this.cuentaHecha = null;
	}

	darPasada() {
		if (this.pasada <= PASADAS_DESPACIO) {
			this.repasarDespacio();
			return;
		}
		this.aristas.forEach(e => this.relajar(e));
		this.cuentaHecha = null;
		if (this.bajan.length > 0) {
			this.paso('pasada.deUnaVez', { pasada: this.pasada, n: this.bajan.length, bajan: this.queBajan() }, { nuevo: this.bajan.map(v => `dist.${v}`) });
		}
	}

	/** Si la pasada se contó de una vez, ya se dijo quién baja y no hay que repetirlo. */
	pasarALaSiguiente() {
		const [pasada, bajan] = [this.pasada, this.queBajan()];
		this.empezarPasada();
		if (pasada <= PASADAS_DESPACIO) {
			this.paso('pasada.otra', { pasada, siguiente: pasada + 1, n: bajan.length, bajan }, { activo: bajan }, pasada === 1 ? { respuesta: 1 } : {});
		}
	}

	queBajan() {
		return [...this.bajan].sort().map(v => this.vertice(v));
	}

	/** Las aristas seguidas que no cambian nada se cuentan juntas. */
	repasarDespacio() {
		let i = 0;
		while (i < this.aristas.length) {
			const saltadas = this.seguidas(i, e => !(e.de in this.distancia));
			const inutiles = this.pasada === 1 ? [] : this.seguidas(i, e => e.de in this.distancia && !this.mejora(e));
			if (saltadas.length > 0) {
				this.saltar(saltadas);
			}
			else if (inutiles.length > 1) {
				this.descartarJuntas(inutiles);
			}
			else {
				this.mirar(this.aristas[i]);
			}
			i = this.revisadas.length;
		}
		this.cuentaHecha = null;
	}

	/** Las aristas consecutivas de la lista que cumplen algo, desde una posición. */
	seguidas(desde, cumple) {
		const fin = this.aristas.findIndex((e, i) => i >= desde && !cumple(e));
		return this.aristas.slice(desde, fin < 0 ? undefined : fin);
	}

	saltar(aristas) {
		const primerSalto = this.pasada === 1 && this.revisadas.every(id => this.arista(id).de in this.distancia);
		this.repasadas(aristas);
		const [primera] = aristas;
		const origenes = [...new Set(aristas.map(e => e.de))].map(v => this.vertice(v));
		this.paso(aristas.length > CABEN_EN_UNA_FRASE ? 'saltar.muchas' : 'saltar', {
			origenes, aristas: aristas.map(nombrar), n: aristas.length,
			primera: nombrar(primera), de: this.vertice(primera.de), a: this.vertice(primera.a)
		}, { descartado: senalar(aristas) }, primerSalto ? { respuesta: 0 } : {});
	}

	descartarJuntas(aristas) {
		this.repasadas(aristas);
		this.paso(aristas.length > CABEN_EN_UNA_FRASE ? 'noMejoran.muchas' : 'noMejoran', { aristas: aristas.map(nombrar), n: aristas.length }, { descartado: senalar(aristas) });
	}

	arista(id) {
		return this.aristas.find(e => e.id === id);
	}

	repasadas(aristas) {
		this.contar('aristas', aristas.length);
		this.revisadas.push(...aristas.map(e => e.id));
		this.cuentaHecha = null;
	}

	mirar(e) {
		const antes = this.distancia[e.a]?.v;
		const datos = { arista: nombrar(e), de: this.vertice(e.de), a: this.vertice(e.a), antes };
		const baja = this.relajar(e);
		Object.assign(datos, { cuenta: this.cuentaHecha.texto, total: this.cuentaHecha.total });
		// Después de la primera pasada, las que no mejoran van juntas: preguntar daría la pista.
		const decidir = i => (this.pasada === 1 ? { respuesta: i } : {});
		if (!baja) {
			this.paso('peor', datos, { descartado: senalar([e]), comparando: [`dist.${e.a}`] }, decidir(1));
			return;
		}
		const marcas = { activo: senalar([e]), nuevo: [datos.a, this.distancia[e.a]] };
		if (antes === undefined) {
			this.paso('descubrir', datos, marcas);
			return;
		}
		this.paso('mejora', datos, marcas, decidir(0));
	}

	mejora(e) {
		return e.de in this.distancia && this.distancia[e.de].v + e.peso < (this.distancia[e.a]?.v ?? Infinity);
	}

	/** Prueba a llegar a un vértice por una arista. Devuelve si su distancia baja. */
	relajar(e) {
		this.repasadas([e]);
		if (!(e.de in this.distancia)) {
			return false;
		}
		const base = this.distancia[e.de].v;
		const total = base + e.peso;
		const baja = this.mejora(e);
		this.cuentaHecha = { vertice: e.a, arista: e.id, total, texto: `${mostrar(base)} ${conSigno(e.peso)} = ${mostrar(total)}` };
		if (baja) {
			this.contar('mejoras');
			this.distancia[e.a] = this.dato(total);
			this.previo[e.a] = e.de;
			if (!this.bajan.includes(e.a)) {
				this.bajan.push(e.a);
			}
		}
		return baja;
	}

	// ---- La comprobación ------------------------------------------------------

	/** Una pasada de más. Devuelve false si algo baja todavía: hay un ciclo que resta. */
	comprobar() {
		this.empezarPasada();
		this.paso('comprobar', { maximo: this.pasadasSuficientes });
		const culpable = this.aristas.findIndex(e => this.mejora(e));
		if (culpable < 0) {
			this.repasadas(this.aristas);
			this.paso('comprobar.bien', {}, {}, { respuesta: 0 });
			return true;
		}
		this.repasadas(this.aristas.slice(0, culpable));
		const e = this.aristas[culpable];
		const antes = this.distancia[e.a].v;
		this.relajar(e);
		this.paso('comprobar.baja', { arista: nombrar(e), a: this.vertice(e.a), antes, total: this.distancia[e.a].v }, { error: [...senalar([e]), this.distancia[e.a]] }, { respuesta: 1 });
		this.cuentaHecha = null;
		this.buscarCiclo(e.a);
		return false;
	}

	/**
	 * La arista que ha bajado puede estar fuera del ciclo, pero viene de él: yendo
	 * hacia atrás se acaba entrando y, una vez dentro, se repite un vértice.
	 */
	buscarCiclo(desde) {
		this.rastro = [desde];
		while (true) {
			const v = this.rastro.at(-1);
			const previo = this.previo[v];
			if (this.rastro.includes(previo)) {
				this.cerrarCiclo(v, previo);
				return;
			}
			this.rastro.push(previo);
			this.paso(this.rastro.length === 2 ? 'ciclo.empieza' : 'ciclo.atras', { v: this.vertice(v), previo: this.vertice(previo) }, { activo: [previo, `previo.${v}`], visitado: this.rastro.slice(0, -1) });
		}
	}

	cerrarCiclo(v, repetido) {
		const i = this.rastro.indexOf(repetido);
		const fuera = this.rastro.slice(0, i).map(x => this.vertice(x));
		this.ciclo = [repetido, ...this.rastro.slice(i + 1).reverse(), repetido];
		const pesos = this.aristasDe(this.ciclo).map(e => e.peso);
		const suma = pesos.reduce((a, b) => a + b, 0);
		const cuenta = `${mostrar(pesos[0])} ${pesos.slice(1).map(conSigno).join(' ')} = ${mostrar(suma)}`;
		this.rastro = [];
		this.paso('ciclo.cerrado', { v: this.vertice(v), repetido: this.vertice(repetido), ciclo: escribirCamino(this.ciclo), cuenta }, { error: this.piezasDelCiclo() });
		if (fuera.length > 0) {
			this.paso('ciclo.fuera', { fuera, n: fuera.length }, { error: this.piezasDelCiclo(), activo: fuera });
		}
		this.repartirSinFin(repetido);
	}

	/** Lo que se alcanza desde un ciclo que resta baja sin fin. Lo demás está bien. */
	repartirSinFin(delCiclo) {
		// Todo ciclo que resta tiene siempre alguna arista que aún baja algo.
		const bajarian = this.aristas.filter(e => this.mejora(e)).map(e => e.a);
		const nombres = ids => ids.map(v => this.vertice(v));
		const senalarSinFin = () => ({ error: this.sinFin.flatMap(v => [v, `dist.${v}`]) });
		this.completo = true;
		this.sinFin = this.alcanzablesDesde([delCiclo]);
		const primeros = this.sinFin;
		this.paso('ciclo.sinFin', { sinFin: nombres(primeros) }, senalarSinFin());
		this.sinFin = this.alcanzablesDesde([delCiclo, ...bajarian]);
		if (this.sinFin.length > primeros.length) {
			this.paso('ciclo.hayOtro', { otros: nombres(this.sinFin.filter(v => !primeros.includes(v))) }, senalarSinFin());
		}
		const buenas = Object.keys(this.distancia).filter(v => v !== this.origen && !this.sinFin.includes(v)).sort();
		if (buenas.length > 0) {
			this.paso('ciclo.buenas', { buenas: nombres(buenas), n: buenas.length }, { solucion: buenas.flatMap(v => [v, `dist.${v}`]) });
		}
	}

	piezasDelCiclo() {
		return [...this.ciclo.slice(1), ...this.aristasDe(this.ciclo)];
	}

	alcanzablesDesde(ids) {
		const vistos = [...new Set(ids)];
		for (const v of vistos) {
			vistos.push(...this.vecinos(v).map(n => n.vertice.id).filter(x => !vistos.includes(x)));
		}
		return vistos.sort();
	}

	// ---- El final -------------------------------------------------------------

	terminar() {
		this.completo = true;
		const origen = this.vertice(this.origen);
		const faltan = this.vertices.filter(v => !(v.id in this.distancia));
		const marcas = { solucion: this.aristasDeLaTabla() };
		if (faltan.length === 0) {
			this.paso('fin.todos', { origen }, marcas);
			return;
		}
		this.paso('fin.faltan', { origen, faltan, n: faltan.length }, { ...marcas, descartado: faltan });
		if (this.hayCicloEntre(faltan.map(v => v.id))) {
			this.paso('fin.cicloAparte', { origen }, { descartado: faltan });
		}
	}

	/**
	 * ¿Suma menos de cero algún ciclo entre estos vértices? El algoritmo no lo mira:
	 * solo sirve para avisar de que hay uno al que no se ha llegado.
	 */
	hayCicloEntre(ids) {
		const d = Object.fromEntries(ids.map(v => [v, 0]));
		const aristas = this.aristas.filter(e => e.de in d && e.a in d);
		const darVuelta = () => aristas.filter(({ de, a, peso }) => {
			const baja = d[de] + peso < d[a];
			d[a] = Math.min(d[a], d[de] + peso);
			return baja;
		}).length > 0;
		return ids.every(darVuelta);
	}

	leerHaciaAtras(origen, destino) {
		this.camino = [destino.id];
		if (destino === origen) {
			this.paso('camino.mismo', { origen }, this.marcasDelCamino());
			return;
		}
		this.paso('camino.empieza', { origen, destino }, { ...this.marcasDelCamino(), activo: [`fila.${destino.id}`] });
		while (this.camino[0] !== this.origen) {
			const v = this.vertice(this.camino[0]);
			const previo = this.vertice(this.previo[v.id]);
			this.camino.unshift(previo.id);
			this.paso('camino.atras', { v, previo }, { ...this.marcasDelCamino(), activo: [`previo.${v.id}`] });
		}
		this.paso('camino.fin', { origen, destino, camino: escribirCamino(this.camino), distancia: this.distancia[destino.id].v }, this.marcasDelCamino());
	}

	marcasDelCamino() {
		return { solucion: [...this.camino, ...this.aristasDe(this.camino)] };
	}

	aristasDe(camino) {
		return camino.slice(1).map((v, i) => this.aristaEntre(camino[i], v));
	}

	/** Por dónde se llega ahora a cada vértice. */
	aristasDeLaTabla() {
		return Object.entries(this.previo).map(([v, previo]) => this.aristaEntre(previo, v));
	}

	describir() {
		if (this.vertices.length === 0) {
			return super.describir();
		}
		if (this.origen === null) {
			return `Grafo dirigido. Lista de aristas: ${this.aristas.map(e => `${e.de} hacia ${e.a}, peso ${mostrar(e.peso)}`).join('; ') || 'vacía'}.`;
		}
		if (this.camino.length > 0) {
			return `Camino de ${this.origen} a ${this.camino.at(-1)}: ${this.camino.join(', ')}.`;
		}
		const partes = this.vertices.map(({ id }) => {
			if (this.sinFin.includes(id)) {
				return `${id} baja sin fin`;
			}
			return id in this.distancia ? `${id} a ${mostrar(this.distancia[id].v)}${id in this.previo ? ` por ${this.previo[id]}` : ''}` : `${id} sin camino`;
		});
		return `Distancias conocidas desde ${this.origen}: ${partes.join('; ')}.`;
	}
}
