import { GrafoRepresentado } from './modelo.js';

/** Matriz de adyacencia: una casilla por cada pareja de vértices. */
export class GrafoMatriz extends GrafoRepresentado {
	get donde() {
		return 'la matriz';
	}

	representar() {
		// El vértice nombres[k] tiene la fila k y la columna k.
		this.nombres = this.vertices.map(v => v.id);
		// Un 1 es un dato, para que se vea viajar; un 0 es un hueco nulo.
		this.celdas = this.nombres.map(() => this.nombres.map(() => null));
		// La fila y la columna que se están leyendo.
		this.mira = { fila: null, columna: null };
		for (const arista of this.aristas) {
			for (const [f, c] of this.casillasDe(arista)) {
				this.celdas[f][c] = this.dato(1);
			}
		}
	}

	/** [fila, columna] de una arista y, si vale en los dos sentidos, la de enfrente. */
	casillasDe({ de, a }) {
		const [i, j] = [this.nombres.indexOf(de), this.nombres.indexOf(a)];
		return this.dirigido ? [[i, j]] : [[i, j], [j, i]];
	}

	/** Lo que se señala en una casilla: su 1 o, si no lo tiene, la propia casilla. */
	sitio(f, c) {
		return this.celdas[f][c] || `m[${f},${c}]`;
	}

	lugares(arista) {
		return this.casillasDe(arista).map(([f, c]) => this.sitio(f, c));
	}

	// ---- Unir y separar -------------------------------------------------------

	apuntar(arista) {
		const { de, a } = arista;
		const [primera, enfrente] = this.casillasDe(arista);
		this.escribir(primera, this.dato(1));
		this.paso('matriz.apunta', { de, a, arista: this.nombrar(arista) }, { nuevo: [this.sitio(...primera)], activo: [arista, `fila:${de}`, `col:${a}`] }, this.dirigido ? this.cualCasilla(de, a) : {});
		if (this.dirigido) {
			this.paso('unaSola', { arista: this.nombrar(arista), de, a }, { activo: [arista] }, { respuesta: 0 });
			return;
		}
		this.escribir(enfrente, this.dato(1));
		this.paso('matriz.apuntaEnfrente', { de, a, arista: this.nombrar(arista) }, { nuevo: [this.sitio(...enfrente)], activo: [arista, `fila:${a}`, `col:${de}`] }, { respuesta: 1 });
	}

	borrar(arista) {
		const { de, a } = arista;
		const nombre = this.nombrarSinEnlace(arista);
		const [primera, enfrente] = this.casillasDe(arista);
		this.escribir(primera, null);
		this.paso('matriz.borra', { de, a }, { activo: [this.sitio(...primera), `fila:${de}`, `col:${a}`], ...(this.dirigido ? {} : { borrar: [this.sitio(...enfrente)] }) });
		if (!this.dirigido) {
			this.escribir(enfrente, null);
			this.paso('matriz.borraEnfrente', { de, a, arista: nombre }, { activo: [this.sitio(...enfrente), `fila:${a}`, `col:${de}`] }, { respuesta: 1 });
		}
	}

	escribir([f, c], que) {
		this.celdas[f][c] = que;
		this.contar('escrituras');
	}

	/** Las dos casillas posibles, por orden de fila; solo una es la buena. */
	cualCasilla(de, a) {
		const opciones = [['{de}', '{a}'], ['{a}', '{de}']].map(([f, c]) => `La de la fila ${f} y la columna ${c}`);
		return { respuesta: de < a ? { correcta: 0, opciones } : { correcta: 1, opciones: opciones.reverse() } };
	}

	// ---- Añadir y quitar vértices ---------------------------------------------

	hacerSitio({ id }) {
		const antes = this.nombres.length;
		this.nombres.push(id);
		this.celdas.forEach(fila => fila.push(null));
		this.celdas.push(this.nombres.map(() => null));
		this.contar('copias', antes * antes);
		this.contar('escrituras', 2 * antes + 1);
		this.paso(antes ? 'matriz.crece' : 'matriz.estrena', { vertice: id, copias: antes * antes }, { nuevo: this.cruz(antes) });
	}

	olvidar(id) {
		const k = this.nombres.indexOf(id);
		this.paso('matriz.sobra', { vertice: id }, { borrar: [`fila:${id}`, `col:${id}`, ...this.cruz(k)] });
		const detras = this.nombres.slice(k + 1);
		this.nombres.splice(k, 1);
		this.celdas.splice(k, 1);
		this.celdas.forEach(fila => fila.splice(k, 1));
		if (detras.length === 0) {
			this.paso('matriz.recorta', { vertice: id });
			return;
		}
		// Solo se quedan quietas las casillas de más arriba y más a la izquierda.
		const movidas = this.nombres.length ** 2 - k ** 2;
		this.contar('movimientos', movidas);
		this.paso('matriz.corre', { vertice: id, detras, cuantos: detras.length, movidas }, { activo: detras.flatMap(n => [`fila:${n}`, `col:${n}`]) });
	}

	/** Las casillas de una fila y de su columna. */
	cruz(k) {
		return this.nombres.flatMap((_, i) => (i === k ? [this.sitio(k, k)] : [this.sitio(k, i), this.sitio(i, k)]));
	}

	// ---- Preguntar ------------------------------------------------------------

	consultar(v, w) {
		const datos = { de: v, a: w };
		const cabeceras = [v, w, `fila:${v.id}`, `col:${w.id}`];
		this.mira = { fila: v.id, columna: w.id };
		this.paso('matriz.cruce', datos, { activo: cabeceras }, this.dirigido ? this.cualCasilla(v.id, w.id) : {});
		const [[f, c]] = this.casillasDe({ de: v.id, a: w.id });
		this.contar('accesos');
		const hay = this.celdas[f][c] !== null;
		this.paso(hay ? 'matriz.si' : 'matriz.no', { ...datos, casillas: this.nombres.length ** 2 },
			{ activo: cabeceras, [hay ? 'encontrado' : 'comparando']: [this.sitio(f, c), this.aristaEntre(v.id, w.id)] });
		this.mira = { fila: null, columna: null };
	}

	vecinosDe(v) {
		const f = this.nombres.indexOf(v.id);
		const casillas = this.nombres.length;
		const hallados = [];
		const fijas = () => ({ activo: [v, `fila:${v.id}`], encontrado: [...this.marcasDe(v, hallados), ...hallados.map(id => this.sitio(f, this.nombres.indexOf(id)))] });
		this.mira.fila = v.id;
		this.paso('matriz.fila', { vertice: v, casillas }, fijas(), casillas > 1 ? { respuesta: 1 } : {});
		this.leerPorTandas(this.nombres.map((_, c) => c), c => this.celdas[f][c],
			ceros => this.paso('matriz.ceros', { columnas: ceros.map(c => this.nombres[c]) }, { ...fijas(), comparando: ceros.map(c => this.sitio(f, c)) }),
			c => {
				hallados.push(this.nombres[c]);
				this.paso('matriz.uno', { vertice: v, vecino: this.vertice(this.nombres[c]) }, fijas());
			});
		this.paso('matriz.fin', { vertice: v, casillas, vecinos: this.oNinguno(hallados) }, fijas());
		this.mira.fila = null;
	}

	contarGrado(v) {
		const k = this.nombres.indexOf(v.id);
		const enFila = this.nombres.filter((_, c) => this.celdas[k][c]);
		const unos = enFila.map(n => this.sitio(k, this.nombres.indexOf(n)));
		this.contar('accesos', this.nombres.length);
		this.mira.fila = v.id;
		this.paso(this.dirigido ? 'matriz.salen' : 'matriz.grado', { vertice: v, grado: enFila.length }, { activo: [v, `fila:${v.id}`], encontrado: [...unos, ...this.aristas.filter(e => e.de === v.id || (!this.dirigido && e.a === v.id))] });
		if (this.dirigido) {
			const enColumna = this.nombres.map((_, f) => this.celdas[f][k]).filter(Boolean);
			this.contar('accesos', this.nombres.length);
			this.mira = { fila: null, columna: v.id };
			this.paso('matriz.llegan', { vertice: v, grado: enColumna.length }, { activo: [v, `col:${v.id}`], encontrado: [...enColumna, ...this.aristas.filter(e => e.a === v.id)] }, this.nombres.length > 1 ? { respuesta: 1 } : {});
		}
		this.mira = { fila: null, columna: null };
	}

	describir() {
		return `${super.describir()} En la matriz, ${this.contadas(this.nombres.length, 'fila', 'filas')} y ${this.contadas(this.nombres.length, 'columna', 'columnas')}.`;
	}
}
