import { mostrar } from '../../../nucleo/textos.js';
import { GrafoEditable } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { aristasHasta, caminosDesde, cicloDesde, cicloQueResta, conSigno, escribirCamino, medir, otroCamino, pesoReal, sumaDe } from './caminos.js';

/** El vértice auxiliar. Los del grafo no pasan de la L, así que no se confunde con ninguno. */
export const AUXILIAR = 'Q';

// Las mismas cosas, en la tabla de flechas y en la de distancias.
export const enLista = e => `lista.${e.id}`;
export const enTabla = (de, a) => `tabla.${de}.${a}`;

/** Vueltas que se cuentan flecha a flecha. A partir de ahí, de una en una. */
const VUELTAS_DESPACIO = 2;
/** Filas de la tabla que se cuentan aparte. Si después quedan aún más, van juntas. */
const FILAS_DESPACIO = 3;
/** Veces que se pregunta cuánto pesará una flecha: más, cansa. */
const PREGUNTAS_DE_PESO = 3;

export class Johnson extends GrafoEditable {
	static ejemplos = GRAFOS;
	static conPeso = true;

	crear({ ejemplo = 'descuentos' } = {}) {
		super.crear({ ejemplo, dirigido: true });
	}

	limpiar() {
		// Qué se enseña al lado: flechas, distancias, camino o truco.
		this.fase = null;
		this.conAuxiliar = false;
		// Lo más barato que cuesta llegar a cada vértice desde el auxiliar.
		this.potencial = null;
		// La flecha por la que se llega con ese potencial.
		this.llegada = {};
		this.mirando = null;
		// Pesos repesados, por el id de su arista.
		this.nuevos = {};
		// filas[A][C] = { nuevo, llegada }: la distancia de A a C con los pesos nuevos.
		this.filas = {};
		// Orígenes cuya fila ya vuelve a estar en los pesos de verdad.
		this.corregidas = [];
		this.origen = null;
		this.definitivos = [];
		this.completo = false;
		// Dos caminos que se comparan y lo que el truco suma a cada flecha.
		this.camino = [];
		this.otro = [];
		this.anulados = false;
		this.truco = 0;
	}

	// ---- Operaciones ----------------------------------------------------------

	calcular() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
			return;
		}
		this.empezar();
		if (!this.buscarPotenciales()) {
			this.abandonar();
			return;
		}
		this.repesar();
		this.llenarTabla();
	}

	/** El mejor camino entre dos vértices, medido con los dos pesos. */
	consultar({ de, a }) {
		[this.camino, this.otro, this.anulados, this.origen] = [[], [], false, null];
		const [v, w] = [this.vertice(de), this.vertice(a)];
		if (!v || !w) {
			this.paso('grafo.noEsta', { vertice: v ? a : de });
			return;
		}
		if (!this.completo) {
			this.limpiar();
			this.paso('consulta.sinTabla');
			return;
		}
		this.fase = 'distancias';
		if (de === a || !(a in this.filas[de])) {
			this.origen = de;
			this.paso(de === a ? 'consulta.mismo' : 'consulta.no', { de: v, a: w }, { activo: [enTabla(de, a)] });
			return;
		}
		this.contarCamino(v, w);
	}

	/** Lo primero que se le ocurre a cualquiera, y por qué no vale. */
	sumarConstante() {
		this.limpiar();
		const minimo = Math.min(0, ...this.aristas.map(e => e.peso));
		if (minimo === 0) {
			this.paso('truco.sobra');
			return;
		}
		const ciclo = cicloQueResta(this.vertices, this.aristas);
		if (ciclo) {
			this.paso('truco.ciclo', { ciclo: escribirCamino(ciclo) }, { error: ciclo });
			return;
		}
		this.fase = 'truco';
		this.truco = -minimo;
		this.paso('truco.suma', { minimo, suma: this.truco }, { activo: this.aristas.filter(e => e.peso === minimo) });
		this.buscarFalloDelTruco();
	}

	// ---- Primera parte: los potenciales ---------------------------------------

	empezar() {
		this.fase = 'flechas';
		const negativas = this.flechas().filter(e => e.peso < 0);
		this.paso(negativas.length ? 'inicio' : 'inicio.positivos', { negativas: negativas.map(nombrar), n: negativas.length }, { error: negativas.flatMap(e => [e, enLista(e)]) });
		this.conAuxiliar = true;
		this.paso(this.vertices.some(v => this.llegaATodos(v)) ? 'auxiliar' : 'auxiliar.necesario', { auxiliar: AUXILIAR }, { nuevo: [AUXILIAR] });
		this.potencial = Object.fromEntries(this.vertices.map(v => [v.id, 0]));
		this.paso('potencial.cero', { auxiliar: AUXILIAR }, { activo: this.vertices.map(v => deAuxiliar(v.id)) });
	}

	/** Bellman-Ford desde el auxiliar. Devuelve false si algún ciclo resta. */
	buscarPotenciales() {
		const n = this.vertices.length;
		for (let vuelta = 1; vuelta <= n; vuelta++) {
			this.contar('vueltas');
			const ultima = vuelta === n;
			const bajan = this.darVuelta(vuelta, ultima);
			if (bajan.length === 0) {
				const nadieBajo = this.vertices.every(v => this.potencial[v.id] === 0);
				this.paso(nadieBajo ? 'potencial.ceros' : 'potencial.listo', { vuelta });
				return true;
			}
			if (ultima) {
				this.senalarCiclo(vuelta, bajan[0]);
				return false;
			}
			if (vuelta > VUELTAS_DESPACIO) {
				this.paso('potencial.vuelta', { vuelta, bajan: this.escribirPotenciales(bajan) }, { activo: bajan });
			}
		}
		return true;
	}

	/** Repasa todas las flechas. La última vuelta solo comprueba: se para en cuanto una baja. */
	darVuelta(vuelta, ultima) {
		const bajan = new Set();
		for (const e of this.flechas()) {
			this.contar('aristas');
			const antes = this.potencial[e.a];
			const base = this.potencial[e.de];
			if (base + e.peso >= antes) {
				continue;
			}
			bajan.add(e.a);
			this.potencial[e.a] = base + e.peso;
			this.llegada[e.a] = e;
			if (ultima) {
				break;
			}
			if (vuelta <= VUELTAS_DESPACIO) {
				this.mirando = e.id;
				this.paso('potencial.baja', { vuelta, de: this.vertice(e.de), a: this.vertice(e.a), cuenta: sumaDe(base, e.peso), antes, total: base + e.peso }, { activo: [e, e.a, enLista(e)] });
				this.mirando = null;
			}
		}
		return [...bajan];
	}

	senalarCiclo(vuelta, v) {
		const ciclo = cicloDesde(v, this.llegada, this.vertices.length);
		this.paso('ciclo', { vuelta, vueltas: vuelta - 1, v: this.vertice(v), n: this.vertices.length, ciclo: escribirCamino(ciclo), suma: medir(ciclo, pesoReal) },
			{ error: ciclo.flatMap(e => [e, enLista(e), e.a]) }, { respuesta: 1 });
	}

	abandonar() {
		this.potencial = null;
		this.conAuxiliar = false;
		this.paso('ciclo.fin', {}, { error: cicloQueResta(this.vertices, this.aristas) });
	}

	// ---- Segunda parte: los pesos nuevos --------------------------------------

	repesar() {
		if (this.hayPotenciales()) {
			this.paso('repesar.regla', {}, {});
			const cambian = e => this.potencial[e.de] !== this.potencial[e.a];
			this.repesarIguales(this.flechas().filter(e => !cambian(e)));
			this.flechas().filter(cambian).forEach((e, i) => this.repesarFlecha(e, i < PREGUNTAS_DE_PESO));
		}
		else {
			this.aristas.forEach(e => { this.nuevos[e.id] = e.peso; });
		}
		this.conAuxiliar = false;
		this.paso('repesar.listo', { auxiliar: AUXILIAR }, { encontrado: this.aristas });
	}

	repesarIguales(iguales) {
		if (iguales.length > 0) {
			iguales.forEach(e => { this.nuevos[e.id] = e.peso; });
			this.contar('calculos', iguales.length);
			this.paso('repesar.iguales', { flechas: iguales.map(nombrar), n: iguales.length }, { activo: iguales.flatMap(e => [e, enLista(e)]) });
		}
	}

	repesarFlecha(e, preguntar) {
		const [sale, llega] = [this.potencial[e.de], this.potencial[e.a]];
		const nuevo = e.peso + sale - llega;
		this.nuevos[e.id] = nuevo;
		this.contar('calculos');
		// Las otras opciones son los despistes de siempre: no tocarlo o cambiar los signos.
		const respuesta = preguntar ? elegirNumero(nuevo, [e.peso, e.peso - sale + llega]) : undefined;
		this.paso('repesar.flecha', { flecha: nombrar(e), peso: e.peso, de: this.vertice(e.de), a: this.vertice(e.a), sale, llega, nuevo }, { activo: [e, enLista(e)] }, { respuesta });
	}

	// ---- Tercera parte: un Dijkstra por vértice -------------------------------

	/** El primero se cuenta entero; el segundo, en dos pasos; los demás, en uno. */
	llenarTabla() {
		this.fase = 'distancias';
		const faltan = [...this.vertices];
		let contados = 0;
		while (faltan.length > 0) {
			if (this.corregidas.length >= FILAS_DESPACIO && faltan.length > FILAS_DESPACIO) {
				this.llenarDeGolpe(faltan.splice(0));
				break;
			}
			const v = faltan.shift();
			if (this.hayPotenciales() && this.vecinos(v.id).length > 0) {
				this.contarOrigen(v, contados++);
				continue;
			}
			this.dijkstra(v);
			this.corregidas.push(v.id);
			this.contarFila(this.vecinos(v.id).length > 0 ? 'fila.directa' : 'fila.sola', v, { n: this.vertices.length });
		}
		this.origen = null;
		this.completo = true;
		this.paso('fin', { n: this.vertices.length });
	}

	/** Si quedan muchas filas, verlas de una en una ya no enseña nada. */
	llenarDeGolpe(vertices) {
		for (const v of vertices) {
			this.dijkstra(v);
			this.corregidas.push(v.id);
		}
		this.origen = null;
		this.paso('fila.resto', { resto: vertices }, { activo: vertices });
	}

	contarOrigen(v, contados) {
		this.dijkstra(v, contados === 0);
		if (contados === 1) {
			this.contarFila('fila.nuevos', v);
		}
		const pregunta = contados === 0 ? this.preguntaDeDeshacer(v) : {};
		this.corregidas.push(v.id);
		this.contarFila(['deshacer', 'fila.corrige'][contados] ?? 'fila.entera', v, { potencial: this.potencial[v.id], ...pregunta.datos }, { respuesta: pregunta.respuesta });
	}

	contarFila(clave, origen, datos = {}, extra = {}) {
		this.paso(clave, { origen, ...datos }, this.marcasDeFila(), extra);
	}

	dijkstra(origen, contarlo = false) {
		this.origen = origen.id;
		this.definitivos = [];
		this.filas[origen.id] = { [origen.id]: { nuevo: 0, llegada: null } };
		for (let espera = this.enEspera(); espera.length > 0; espera = this.enEspera()) {
			const v = espera[0];
			const respuesta = this.preguntaQuienSale(espera);
			this.definitivos.push(v);
			this.contar('visitas');
			const mejoran = this.mirarFlechasDe(v);
			if (contarlo) {
				this.contarSalida(origen, v, mejoran, respuesta);
			}
		}
	}

	contarSalida(origen, v, mejoran, respuesta) {
		const fila = this.filas[origen.id];
		const datos = { origen, v: this.vertice(v), distancia: fila[v].nuevo, n: mejoran.length, mejoran: mejoran.map(u => `${u} a ${fila[u].nuevo}`).join(', ') };
		const clave = v === origen.id ? 'dijkstra.empieza' : mejoran.length > 0 ? 'dijkstra.sale' : 'dijkstra.nada';
		this.paso(clave, datos, { ...this.marcasDeFila([v, enTabla(origen.id, v)]), nuevo: mejoran.map(u => enTabla(origen.id, u)) }, v === origen.id ? {} : { respuesta });
	}

	/** Devuelve los vértices a los que ahora se llega mejor. */
	mirarFlechasDe(v) {
		const fila = this.filas[this.origen];
		const mejoran = [];
		for (const { vertice: u, arista } of this.vecinos(v)) {
			this.contar('aristas');
			const total = fila[v].nuevo + this.nuevos[arista.id];
			if (total < (fila[u.id]?.nuevo ?? Infinity)) {
				fila[u.id] = { nuevo: total, llegada: arista };
				mejoran.push(u.id);
			}
		}
		return mejoran;
	}

	/** Los que tienen distancia pero todavía no es definitiva, el más cercano primero. */
	enEspera() {
		const fila = this.filas[this.origen];
		return Object.keys(fila).filter(v => !this.definitivos.includes(v)).sort((p, q) => fila[p].nuevo - fila[q].nuevo || (p < q ? -1 : 1));
	}

	// ---- Los caminos ----------------------------------------------------------

	contarCamino(v, w) {
		this.fase = 'camino';
		this.camino = aristasHasta(w.id, Object.fromEntries(Object.entries(this.filas[v.id]).map(([u, celda]) => [u, celda.llegada])));
		const [real, nuevo] = [medir(this.camino, pesoReal), medir(this.camino, e => this.nuevos[e.id])];
		const datos = { de: v, a: w, camino: escribirCamino(this.camino), real, nuevo, diferencia: conSigno(nuevo - real) };
		const marcas = { solucion: this.camino.flatMap(e => [e, e.de, e.a]) };
		this.paso('consulta.camino', datos, marcas);
		if (this.camino.length > 1 && this.hayPotenciales()) {
			this.anulados = true;
			this.paso('consulta.anula', datos, marcas);
		}
		this.compararConOtro(marcas);
	}

	compararConOtro(marcas) {
		this.otro = otroCamino(this.camino, this.aristas);
		if (this.otro.length > 0) {
			const [antes, despues] = [medir(this.otro, pesoReal), medir(this.otro, e => this.nuevos[e.id])];
			const propias = this.otro.filter(e => !this.camino.includes(e));
			this.paso(antes === despues ? 'consulta.otroIgual' : 'consulta.otro', { otro: escribirCamino(this.otro), antes, despues, diferencia: conSigno(despues - antes) }, { ...marcas, comparando: propias }, {});
		}
	}

	/** La primera pareja en la que, con el truco, gana un camino que no es el mejor. */
	buscarFalloDelTruco() {
		const conTruco = e => e.peso + this.truco;
		// Si varios empatan de verdad, el de menos flechas: es el que mejor aguanta el truco.
		const conPocasFlechas = e => e.peso * 100 + 1;
		for (const de of this.vertices) {
			const [bien, mal] = [conPocasFlechas, conTruco].map(pesoDe => caminosDesde(de.id, this.aristas, pesoDe));
			const a = this.vertices.find(v => mal.distancia[v.id] < medir(bien.hasta(v.id), conTruco));
			if (a) {
				this.contarFalloDelTruco(de, a, bien.hasta(a.id), mal.hasta(a.id));
				return;
			}
		}
		this.paso('truco.suerte', { suma: this.truco });
	}

	contarFalloDelTruco(de, a, bueno, malo) {
		this.camino = bueno;
		const solucion = [...bueno, de, a];
		const datos = { de, a, suma: this.truco, bueno: escribirCamino(bueno), malo: escribirCamino(malo), real: medir(bueno, pesoReal), realMalo: medir(malo, pesoReal), flechasBueno: bueno.length, flechasMalo: malo.length };
		this.paso('truco.antes', datos, { solucion });
		this.otro = malo;
		this.paso('truco.falla', { ...datos, totalBueno: datos.real + bueno.length * this.truco, totalMalo: datos.realMalo + malo.length * this.truco },
			{ solucion, error: [...malo.filter(e => !bueno.includes(e)), 'fila.otro'] }, { respuesta: 1 });
	}

	// ---- Predecir -------------------------------------------------------------

	/** Con empate o con uno solo esperando no hay nada que adivinar. */
	preguntaQuienSale(espera) {
		const fila = this.filas[this.origen];
		if (espera.length < 2 || fila[espera[0]].nuevo === fila[espera[1]].nuevo) {
			return undefined;
		}
		const opciones = espera.slice(0, 4).sort();
		return { correcta: opciones.indexOf(espera[0]), opciones };
	}

	/** Se pregunta por el destino al que más le cambia el número. */
	preguntaDeDeshacer(origen) {
		const cambio = v => this.potencial[v] - this.potencial[origen.id];
		const fila = this.filas[origen.id];
		const [destino] = Object.keys(fila).sort((p, q) => Math.abs(cambio(q)) - Math.abs(cambio(p)) || (p < q ? -1 : 1));
		const { nuevo } = fila[destino];
		return {
			datos: { destino: this.vertice(destino), nuevo, potencialDestino: this.potencial[destino] },
			respuesta: elegirNumero(nuevo + cambio(destino), [nuevo, nuevo - cambio(destino)])
		};
	}

	// ---- Consultas ------------------------------------------------------------

	/** Las aristas por orden alfabético: así se repasan y así salen en la lista. */
	flechas() {
		return [...this.aristas].sort((p, q) => (`${p.de}${p.a}` < `${q.de}${q.a}` ? -1 : 1));
	}

	/** Si todos los potenciales son 0, repesar no cambia nada. */
	hayPotenciales() {
		return this.potencial !== null && Object.values(this.potencial).some(p => p !== 0);
	}

	/** La distancia con los pesos de verdad, deshaciendo el cambio. */
	distancia(de, a) {
		const celda = this.filas[de]?.[a];
		return celda ? celda.nuevo - this.potencial[de] + this.potencial[a] : Infinity;
	}

	llegaATodos(v) {
		return Object.keys(caminosDesde(v.id, this.aristas, () => 0).distancia).length === this.vertices.length;
	}

	escribirPotenciales(vertices) {
		return [...vertices].sort().map(v => `${v} a ${mostrar(this.potencial[v])}`).join(', ');
	}

	marcasDeFila(activo = []) {
		return {
			visitado: this.definitivos,
			frontera: this.enEspera(),
			solucion: Object.values(this.filas[this.origen]).map(c => c.llegada).filter(Boolean),
			activo: [this.origen, ...activo]
		};
	}

	describir() {
		if (this.vertices.length === 0) {
			return super.describir();
		}
		if (this.corregidas.length > 0) {
			const fila = de => this.vertices.filter(v => v.id !== de).map(v => `a ${v.id}, ${mostrar(this.distancia(de, v.id))}`).join('; ');
			return `Distancias. ${this.corregidas.map(de => `Desde ${de}: ${fila(de) || 'nadie más'}.`).join(' ')}`;
		}
		const flechas = this.flechas().map(e => `${nombrar(e)} pesa ${mostrar(this.nuevos[e.id] ?? e.peso)}`).join('; ') || 'ninguna';
		return `Vértices: ${this.vertices.map(v => v.id).join(', ')}. Flechas: ${flechas}.${this.potencial ? ` Potenciales: ${this.vertices.map(v => `${v.id}, ${mostrar(this.potencial[v.id])}`).join('; ')}.` : ''}`;
	}
}

// ---- Nombres --------------------------------------------------------------------

export const deAuxiliar = v => `${AUXILIAR}>${v}`;
const nombrar = e => `${e.de} → ${e.a}`;

/** Una pregunta entre números, de menor a mayor. Sin al menos dos distintos no se hace. */
function elegirNumero(correcto, otros) {
	const opciones = [...new Set([correcto, ...otros])].sort((p, q) => p - q);
	return opciones.length < 2 ? undefined : { correcta: opciones.indexOf(correcto), opciones: opciones.map(mostrar) };
}
