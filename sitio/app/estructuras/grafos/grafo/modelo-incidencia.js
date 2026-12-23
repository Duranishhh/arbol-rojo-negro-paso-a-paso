import { GrafoRepresentado } from './modelo.js';

/** Matriz de incidencia: una fila por vértice y una columna por arista. */
export class GrafoIncidencia extends GrafoRepresentado {
	get donde() {
		return 'la matriz';
	}

	representar() {
		this.nombres = this.vertices.map(v => v.id);
		// Se guarda por columnas, que es como crece: { v: 'e1', marcas: [dato o nulo] }.
		this.columnas = [];
		// La fila y la columna que se están leyendo.
		this.mira = { fila: null, columna: null };
		for (const arista of this.aristas) {
			this.nuevaColumna(arista);
			this.marcarExtremos(arista);
		}
	}

	// ---- Las columnas ---------------------------------------------------------

	/** Bautiza la arista y le da una columna de ceros. */
	nuevaColumna(arista) {
		let n = 1;
		while (this.columnas.some(c => c.v === `e${n}`)) {
			n++;
		}
		arista.nombre = `e${n}`;
		this.columnas.push({ v: arista.nombre, marcas: this.nombres.map(() => null) });
	}

	marcarExtremos({ nombre, de, a }) {
		const { marcas } = this.columna(nombre);
		marcas[this.nombres.indexOf(de)] = this.dato(this.dirigido ? -1 : 1);
		marcas[this.nombres.indexOf(a)] = this.dato(this.dirigido ? '+1' : 1);
	}

	columna(nombre) {
		return this.columnas.find(c => c.v === nombre);
	}

	aristaLlamada(nombre) {
		return this.aristas.find(e => e.nombre === nombre);
	}

	/** Lo que se señala en una casilla: su marca o, si es un 0, la propia casilla. */
	sitio(f, columna) {
		return columna.marcas[f] || `m[${f},${this.columnas.indexOf(columna)}]`;
	}

	lugares({ nombre }) {
		const columna = this.columna(nombre);
		return [`col:${nombre}`, ...this.nombres.map((_, f) => this.sitio(f, columna))];
	}

	/** En un grafo dirigido, el −1 dice de dónde sale la arista. */
	saleDe(f, columna) {
		return !this.dirigido || columna.marcas[f].v === -1;
	}

	/** La fila de la otra marca de una columna. */
	otraFila(f, columna) {
		return columna.marcas.findIndex((marca, i) => marca && i !== f);
	}

	// ---- Unir y separar -------------------------------------------------------

	apuntar(arista) {
		this.nuevaColumna(arista);
		const { nombre, de, a } = arista;
		this.contar('escrituras', this.nombres.length);
		this.paso('incidencia.columna', { nombre: this.nombreDe(arista) }, { activo: [arista], nuevo: this.lugares(arista) });
		this.marcarExtremos(arista);
		this.contar('escrituras', 2);
		const marcas = this.columna(nombre).marcas.filter(Boolean);
		this.paso(this.dirigido ? 'incidencia.sentido' : 'incidencia.extremos', { nombre: this.nombreDe(arista), de, a }, { activo: [arista, `fila:${de}`, `fila:${a}`], nuevo: marcas }, this.nombres.length > 2 ? { respuesta: 1 } : {});
	}

	nombreDe({ nombre, id }) {
		return { texto: nombre, id };
	}

	borrar({ nombre, de, a }) {
		const i = this.columnas.findIndex(c => c.v === nombre);
		// Se lee la fila de un extremo y, donde la arista puede servir, también la del otro.
		const f = this.nombres.indexOf(de);
		this.contar('accesos', i + 1 + this.columnas.slice(0, i + 1).filter(c => c.marcas[f] && this.saleDe(f, c)).length);
		this.paso(this.dirigido ? 'incidencia.buscaSentido' : 'incidencia.busca', { nombre, de, a }, { activo: [`fila:${de}`, `fila:${a}`], borrar: this.lugares({ nombre }) });
		this.columnas.splice(i, 1);
		const detras = this.columnas.length - i;
		this.contar('movimientos', detras * this.nombres.length);
		this.paso(detras ? 'incidencia.corre' : 'incidencia.recorta', { nombre, detras }, { activo: this.columnas.slice(i).map(c => `col:${c.v}`) });
	}

	// ---- Añadir y quitar vértices ---------------------------------------------

	hacerSitio({ id }) {
		const f = this.nombres.length;
		this.nombres.push(id);
		this.columnas.forEach(c => c.marcas.push(null));
		const copias = f * this.columnas.length;
		this.contar('copias', copias);
		this.contar('escrituras', this.columnas.length);
		this.paso(copias ? 'incidencia.fila' : 'incidencia.filaVacia', { vertice: id, copias }, { nuevo: [`fila:${id}`, ...this.columnas.map(c => this.sitio(f, c))] });
	}

	olvidar(id, suyas) {
		const f = this.nombres.indexOf(id);
		this.contar('accesos', this.columnas.length);
		if (suyas.length > 0) {
			const nombres = suyas.map(e => e.nombre);
			const primera = this.columnas.findIndex(c => nombres.includes(c.v));
			this.paso('incidencia.sobran', { vertice: id, cuantas: nombres.length, nombres }, { activo: [`fila:${id}`], borrar: suyas.flatMap(e => this.lugares(e)) });
			this.columnas = this.columnas.filter(c => !nombres.includes(c.v));
			this.contar('movimientos', (this.columnas.length - primera) * this.nombres.length);
			this.paso('incidencia.junta', { cuantas: nombres.length, quedan: this.columnas.length }, { borrar: [`fila:${id}`, ...this.columnas.map(c => this.sitio(f, c))] });
		}
		this.nombres.splice(f, 1);
		this.columnas.forEach(c => c.marcas.splice(f, 1));
		this.contar('movimientos', (this.nombres.length - f) * this.columnas.length);
		this.paso('incidencia.sinFila', { vertice: id });
	}

	// ---- Preguntar ------------------------------------------------------------

	/** Lee la fila de un vértice y se detiene en cada marca. */
	leerFila(v, extra, alMirar) {
		const f = this.nombres.indexOf(v.id);
		this.mira.fila = v.id;
		this.leerPorTandas(this.columnas, c => c.marcas[f],
			tanda => this.paso('incidencia.ceros', { vertice: v, cuantas: tanda.length, columnas: tanda.map(c => c.v) }, { ...extra(), comparando: tanda.map(c => this.sitio(f, c)) }),
			c => alMirar(c, f, { vertice: v, nombre: this.nombreDe(this.aristaLlamada(c.v)) }));
	}

	consultar(v, w) {
		const g = this.nombres.indexOf(w.id);
		const cabeceras = () => ({ activo: [v, w, `fila:${v.id}`, `fila:${w.id}`] });
		let hay = false;
		this.leerFila(v, cabeceras, (c, f, datos) => {
			if (!this.saleDe(f, c)) {
				this.paso('incidencia.llega', datos, { ...cabeceras(), descartado: [c.marcas[f], this.aristaLlamada(c.v)] });
				return false;
			}
			this.contar('accesos');
			hay = c.marcas[g] !== null;
			this.paso(hay ? 'incidencia.une' : 'incidencia.noUne', { ...datos, a: w }, { ...cabeceras(), [hay ? 'encontrado' : 'comparando']: [`col:${c.v}`, this.sitio(f, c), this.sitio(g, c), this.aristaLlamada(c.v)] }, { respuesta: hay ? 0 : 1 });
			return hay;
		});
		if (!hay) {
			this.paso('incidencia.ninguna', { de: v, a: w }, cabeceras());
		}
		this.mira.fila = null;
	}

	vecinosDe(v) {
		const hallados = [];
		const vistas = [];
		const fijas = () => ({ activo: [v, `fila:${v.id}`], encontrado: [...vistas, ...this.marcasDe(v, hallados)] });
		this.leerFila(v, fijas, (c, f, datos) => {
			if (!this.saleDe(f, c)) {
				this.paso('incidencia.llega', datos, { ...fijas(), descartado: [c.marcas[f], this.aristaLlamada(c.v)] });
				return;
			}
			const g = this.otraFila(f, c);
			// Se recorre la columna desde arriba hasta la otra marca; la de esta fila ya está leída.
			this.contar('accesos', g < f ? g + 1 : g);
			hallados.push(this.nombres[g]);
			vistas.push(c.marcas[f], c.marcas[g]);
			this.mira.columna = c.v;
			this.paso('incidencia.vecino', { ...datos, vecino: this.vertice(this.nombres[g]) }, fijas());
			this.mira.columna = null;
		});
		this.paso('incidencia.fin', { vertice: v, vecinos: this.oNinguno(hallados) }, fijas());
		this.mira.fila = null;
	}

	contarGrado(v) {
		const f = this.nombres.indexOf(v.id);
		const suyas = this.columnas.filter(c => c.marcas[f]);
		const salen = suyas.filter(c => this.saleDe(f, c)).length;
		this.contar('accesos', this.columnas.length);
		this.mira.fila = v.id;
		this.paso(this.dirigido ? 'incidencia.gradoDirigido' : 'incidencia.grado', { vertice: v, grado: suyas.length, salen, llegan: suyas.length - salen },
			{ activo: [v, `fila:${v.id}`], encontrado: suyas.flatMap(c => [c.marcas[f], this.aristaLlamada(c.v)]) });
		this.mira.fila = null;
	}

	describir() {
		return `${super.describir()} En la matriz, ${this.contadas(this.nombres.length, 'fila', 'filas')} y ${this.contadas(this.columnas.length, 'columna', 'columnas')}.`;
	}
}
