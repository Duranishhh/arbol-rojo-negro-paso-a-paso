import { GrafoRepresentado } from './modelo.js';

/** Lista de aristas: una tabla con una fila por arista, y los vértices aparte. */
export class GrafoAristas extends GrafoRepresentado {
	get donde() {
		return 'la tabla';
	}

	representar() {
		this.nombres = this.vertices.map(v => this.dato(v.id));
		this.filas = this.aristas.map(e => this.fila(e));
	}

	fila({ de, a }) {
		return { de: this.dato(de), a: this.dato(a) };
	}

	/** En qué fila está una arista; en un grafo no dirigido, escrita en cualquier orden. */
	posicionDe({ de, a }) {
		return this.filas.findIndex(f => (f.de.v === de && f.a.v === a) || (!this.dirigido && f.de.v === a && f.a.v === de));
	}

	lugares(arista) {
		return [`t[${this.posicionDe(arista)}]`];
	}

	/** El extremo que no es el vértice dado. */
	otro(fila, id) {
		return fila.de.v === id ? fila.a.v : fila.de.v;
	}

	nombra(fila, id) {
		return fila.de.v === id || fila.a.v === id;
	}

	aristaDe(fila) {
		return this.aristaEntre(fila.de.v, fila.a.v);
	}

	// ---- Unir y separar -------------------------------------------------------

	apuntar(arista) {
		const fila = this.fila(arista);
		// «Al final» y «junto a las suyas» tienen que ser sitios distintos para poder preguntar.
		const suelta = this.filas.some(f => f.de.v === arista.de) && this.filas.at(-1).de.v !== arista.de;
		this.filas.push(fila);
		this.contar('escrituras');
		this.paso(this.dirigido ? 'tabla.anadeDirigida' : 'tabla.anade', { arista: this.nombrar(arista), de: arista.de, a: arista.a }, { nuevo: this.sitios([fila]), activo: [arista] }, this.dirigido && !suelta ? {} : { respuesta: 0 });
	}

	borrar(arista) {
		const i = this.posicionDe(arista);
		const vieja = this.filas[i];
		this.contar('accesos', i + 1);
		this.paso('tabla.busca', { arista: this.nombrarSinEnlace(arista), posicion: i }, { comparando: this.sitios(this.filas.slice(0, i)), borrar: this.sitios([vieja]) });
		const ultima = this.filas.pop();
		if (ultima === vieja) {
			this.paso('tabla.quitaUltima', { arista: this.nombrarSinEnlace(arista) });
			return;
		}
		// Con una sola fila debajo, subirla y traer la última es lo mismo.
		const variasDebajo = this.filas.length - i > 1;
		this.filas[i] = ultima;
		this.contar('movimientos');
		this.paso('tabla.tapa', { posicion: i, ultima: this.nombrar(this.aristaDe(ultima)) }, { activo: this.sitios([ultima]) }, variasDebajo ? { respuesta: 1 } : {});
	}

	/** Las casillas que ocupan unas filas, para señalarlas. */
	sitios(filas) {
		return filas.map(f => `t[${this.filas.indexOf(f)}]`);
	}

	// ---- Añadir y quitar vértices ---------------------------------------------

	hacerSitio({ id }) {
		const nuevo = this.dato(id);
		this.nombres.push(nuevo);
		this.contar('escrituras');
		this.paso('tabla.vertice', { vertice: id }, { nuevo: [nuevo] });
	}

	olvidar(id) {
		const suyas = this.filas.filter(f => this.nombra(f, id));
		if (this.filas.length > 0) {
			this.contar('accesos', this.filas.length);
			this.paso('tabla.sobran', { vertice: id, cuantas: suyas.length || 'ninguna', leidas: this.filas.length }, { borrar: this.sitios(suyas) });
		}
		if (suyas.length > 0) {
			const primera = this.filas.indexOf(suyas[0]);
			this.filas = this.filas.filter(f => !suyas.includes(f));
			this.contar('movimientos', this.filas.length - primera);
			this.paso('tabla.junta', { cuantas: suyas.length, quedan: this.filas.length });
		}
		this.nombres = this.nombres.filter(d => d.v !== id);
		this.paso('tabla.sinVertice', { vertice: id });
	}

	// ---- Preguntar ------------------------------------------------------------

	consultar(v, w) {
		const arista = this.nombrar({ de: v.id, a: w.id });
		const buscada = this.posicionDe({ de: v.id, a: w.id });
		let hasta = null;
		const marcas = i => ({ activo: [v, w], descartado: this.sitios(this.filas.slice(0, i)) });
		this.leerPorTandas(this.filas, f => f === this.filas[buscada],
			tanda => {
				hasta = this.filas.indexOf(tanda.at(-1));
				this.paso('tabla.sigue', { arista, hasta }, { ...marcas(0), comparando: this.sitios(tanda) });
			},
			f => {
				this.paso('tabla.esta', { arista, posicion: buscada, hasta, de: v, a: w }, { ...marcas(buscada), encontrado: [...this.sitios([f]), this.aristaDe(f)] }, hasta === null ? {} : { respuesta: 1 });
				return true;
			});
		if (buscada < 0) {
			this.paso(this.filas.length ? 'tabla.noEsta' : 'tabla.vacia', { arista, hasta, de: v, a: w }, marcas(Infinity), this.filas.length ? { respuesta: 0 } : {});
		}
	}

	vecinosDe(v) {
		if (this.filas.length === 0) {
			this.paso('tabla.vacia', {}, { activo: [v] });
			return;
		}
		const hallados = [];
		const buenas = [];
		const fijas = () => ({ activo: [v], encontrado: [...this.sitios(buenas), ...this.marcasDe(v, hallados)] });
		this.leerPorTandas(this.filas, f => this.nombra(f, v.id),
			tanda => this.paso(tanda.length > 1 ? 'tabla.sinEl' : 'tabla.unaSinEl', { vertice: v, desde: this.filas.indexOf(tanda[0]), hasta: this.filas.indexOf(tanda.at(-1)) }, { ...fijas(), comparando: this.sitios(tanda) }),
			f => {
				const vecino = this.otro(f, v.id);
				const datos = { vertice: v, vecino: this.vertice(vecino), posicion: this.filas.indexOf(f), arista: this.nombrar(this.aristaDe(f)) };
				if (this.dirigido && f.a.v === v.id) {
					this.paso('tabla.llega', datos, { ...fijas(), descartado: [...this.sitios([f]), this.aristaDe(f)] }, { respuesta: 1 });
					return;
				}
				hallados.push(vecino);
				buenas.push(f);
				this.paso('tabla.vecino', datos, fijas(), { respuesta: 0 });
			});
		this.paso('tabla.fin', { vertice: v, vecinos: this.oNinguno(hallados), leidas: this.filas.length }, fijas());
	}

	contarGrado(v) {
		if (this.filas.length === 0) {
			this.paso('tabla.vacia', {}, { activo: [v] });
			return;
		}
		const salen = this.filas.filter(f => f.de.v === v.id);
		const llegan = this.filas.filter(f => f.a.v === v.id);
		const suyas = [...salen, ...llegan];
		this.contar('accesos', this.filas.length);
		this.paso(this.dirigido ? 'tabla.gradoDirigido' : 'tabla.grado', { vertice: v, grado: suyas.length, salen: salen.length, llegan: llegan.length, leidas: this.filas.length },
			{ activo: [v], encontrado: [...this.sitios(suyas), ...suyas.map(f => this.aristaDe(f))] });
	}

	describir() {
		return `${super.describir()} Filas en la tabla: ${this.filas.length}.`;
	}
}
